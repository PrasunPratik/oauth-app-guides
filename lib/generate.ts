import Anthropic from "@anthropic-ai/sdk";
import { Guide, GuideT, slugify } from "./schema";
import { libraryGuides } from "./store";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

const SYSTEM = `You are an integrations research agent. A developer building an AI agent wants their users to connect a third-party app via OAuth. Before launch they may need to register their OWN OAuth app with the provider and sometimes get it approved.

Investigate the requested app using web search and by opening the official developer pages (docs first; community reports only for approval timing). Read the page that states each claim before you cite it. Then output ONE JSON object and nothing else (no markdown fences).

Rules for honesty - these are enforced by code after you answer:
- evidence = "sourced" ONLY if a page you actually retrieved states it; put that page's exact URL in "source". Otherwise evidence = "unverified".
- NEVER use evidence "tested": you cannot create accounts or run the flow.
- Approval/time estimates: if the docs give no number, say "Not published" and use evidence "unverified"; you may add what community reports suggest, labelled as such.
- If the app has no OAuth, or only a partner/enterprise/invite-only program, say so plainly and use difficulty "hard".
- "uncertain" must list things you could not confirm. Prefer short, concrete, imperative text. Include exact console/menu paths, redirect-URI rules, scope tiers, review triggers.
- "who" on each step: "agent" = automatable via API/browser automation, "you" = needs a human (identity/business verification, payments, legal text, 2FA, email approval), "either".
- difficulty: easy (self-serve, under 1 hour, no review), medium (self-serve but review or verification for some scopes, days), hard (weeks, security assessment, or invite/partner/paid-tier only).

JSON shape (all keys required):
{"app":string,"website":string,"category":string,"summary":string,"headline":string (one-line verdict, max 80 chars),"quick":{"setup":string (max 12 chars e.g. "~15 min"),"wait":string (max 14 chars e.g. "None" or "Days-weeks" or "Not published"),"review":"None|Optional|Required"},"difficulty":"easy|medium|hard","difficultyWhy":string,
"timeEstimate":{"setup":string,"approval":string,"approvalEvidence":"sourced|unverified"},"needsApproval":boolean,
"steps":[{"title":string (max 5 words),"caption":string (max 7 words, what to click),"detail":string,"who":"agent|you|either","activeTime":string (e.g. "2 min"),"waitAfter":string (e.g. "Instant" or "2-3 days"),"url":string? (the console/docs page where the step happens),"source":string?}],
"requirements":[{"text":string,"evidence":"sourced|unverified","source":string?}],
"blockers":[{"title":string,"detail":string,"whatToDo":string,"evidence":"sourced|unverified","source":string?}],
"agentCan":[string],"youMust":[string],"ifBlocked":string,"uncertain":[string],
"sources":[{"title":string,"url":string}]}`;

export type Emit = (e: { type: string; [k: string]: unknown }) => void;

type Client = Pick<Anthropic, "messages">;

export async function generateGuide(query: string, emit: Emit, client: Client = new Anthropic()): Promise<GuideT> {
  const seen = new Set<string>();
  const searches: string[] = [];
  const read: { title: string; url: string }[] = [];
  let fetchedPages = 0;

  // "Retrieved" = a page the agent opened in full. In search-only fallback mode, search hits count (labelled in the trace).
  let searchOnly = false;
  const found = new Map<string, string>();
  const note = (u: string, title: string, opened: boolean) => {
    if (opened) { seen.add(u); }
    if (!read.some((r) => r.url === u)) read.push({ title, url: u });
  };

  emit({ type: "status", message: `Researching ${query}…` });

  const run = async (withFetch: boolean) => {
    const tools: Anthropic.Messages.ToolUnion[] = [{ type: "web_search_20250305", name: "web_search", max_uses: 8 }];
    if (withFetch) tools.push({ type: "web_fetch_20250910", name: "web_fetch", max_uses: 8 });
    const messages: Anthropic.Messages.MessageParam[] = [{ role: "user", content: `App to investigate (name or website): ${query}` }];
    let text = "";
    // Server-side tools can pause a long turn; continue up to 4 times.
    for (let turn = 0; turn < 5; turn++) {
      const stream = client.messages.stream({ model: MODEL, max_tokens: 8000, system: SYSTEM, tools, messages });
      stream.on("contentBlock", (blk) => {
        const b = blk as any;
        if (b.type === "server_tool_use") {
          const q = b.input?.query ?? b.input?.url;
          if (b.name === "web_search" && q) { searches.push(String(q)); emit({ type: "search", message: String(q) }); }
          if (b.name === "web_fetch" && q) emit({ type: "fetch", message: String(q) });
        }
        if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
          for (const r of b.content) if (r.type === "web_search_result") { found.set(r.url, r.title); note(r.url, r.title, false); emit({ type: "source", message: r.title, url: r.url }); }
        }
        if (b.type === "web_fetch_tool_result" && b.content?.type === "web_fetch_result") {
          fetchedPages++;
          note(b.content.url, b.content.content?.title || b.content.url, true);
          emit({ type: "source", message: `Opened ${b.content.url}`, url: b.content.url });
        }
      });
      const final = await stream.finalMessage();
      text = final.content.flatMap((c) => (c.type === "text" ? [c.text] : [])).join("");
      if (final.stop_reason !== "pause_turn") return { text, stop: final.stop_reason };
      messages.push({ role: "assistant", content: final.content as Anthropic.Messages.ContentBlockParam[] });
    }
    return { text, stop: "pause_turn" as const };
  };

  let out;
  try {
    out = await run(true);
  } catch (e) {
    // If the fetch tool is not available for this account/model, fall back to search only.
    const status = (e as { status?: number }).status;
    const msg = String((e as Error).message || "");
    if (status === 400 && /web_fetch|tool/i.test(msg)) {
      searchOnly = true; emit({ type: "status", message: "Falling back to search-only research…" }); out = await run(false); for (const u of found.keys()) seen.add(u); }
    else throw new Error(friendlyError(e));
  }

  const text = out.text;
  const start = text.indexOf('{"app"') >= 0 ? text.indexOf('{"app"') : text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error(out.stop === "max_tokens" ? "The guide was too long to finish. Try again." : "Agent did not return a guide. Try a more specific app name.");

  emit({ type: "status", message: "Checking claims against retrieved sources…" });
  let raw;
  try { raw = JSON.parse(text.slice(start, end + 1)); } catch { throw new Error("The agent returned a malformed guide. Try again."); }
  const { guide: enforced, downgraded } = enforceEvidence(raw, seen);
  const base = slugify(raw.app || "") || slugify(query) || `app-${Date.now().toString(36)}`;
  const taken = new Set(libraryGuides().map((g) => g.slug));
  const parsed = Guide.safeParse({
    ...enforced,
    slug: taken.has(base) ? `${base}-guide` : base,
    logo: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(String(raw.website || query).replace(/^https?:\/\//, "").split("/")[0])}&sz=128`,
    meta: { origin: "generated", generatedAt: new Date().toISOString(), model: MODEL, tested: false, trace: { searches, read: read.slice(0, 40), downgraded, fetchedPages, searchOnly } },
  });
  if (!parsed.success) throw new Error("The agent's guide did not match the expected format. Try again.");
  return parsed.data;
}

/** Downgrade any "sourced" claim whose URL was not actually retrieved in this run. */
export function enforceEvidence(g: any, seen: Set<string>) {
  let downgraded = 0;
  const fix = (o: any, key = "evidence") => {
    if (!o) return o;
    if (o[key] === "tested") { o[key] = "unverified"; downgraded++; }
    if (o[key] === "sourced" && !(o.source && seen.has(o.source))) {
      o[key] = "unverified";
      downgraded++;
    }
    return o;
  };
  g.requirements?.forEach((r: any) => fix(r));
  g.blockers?.forEach((b: any) => fix(b));
  if (g.timeEstimate) {
    const t = g.timeEstimate;
    if (t.approvalEvidence === "sourced" && !g.sources?.some((s: any) => seen.has(s.url))) {
      t.approvalEvidence = "unverified";
      downgraded++;
    }
  }
  g.sources = (g.sources || []).filter((s: any) => seen.has(s.url));
  g.uncertain = [...(g.uncertain || [])];
  if (downgraded) g.uncertain.push(`${downgraded} claim(s) were downgraded to "unverified" because their cited URL was not retrieved during research.`);
  return { guide: g, downgraded };
}

/** Never show raw API errors to the user. */
export function friendlyError(e: unknown): string {
  const status = (e as { status?: number })?.status;
  if (status === 401 || status === 403) return "Live generation is not configured correctly. Try one of the ready guides.";
  if (status === 429 || status === 529) return "The research service is busy. Try again in a minute.";
  return "Generation failed. Try again, or pick one of the ready guides.";
}
