import Anthropic from "@anthropic-ai/sdk";
import { Guide, GuideT, slugify } from "./schema";

export const MODEL = process.env.ANTHROPIC_MODEL || "claude-sonnet-5-5";

const SYSTEM = `You are an integrations research agent. A developer building an AI agent wants their users to connect a third-party app via OAuth. Before launch they may need to register their OWN OAuth app with the provider and sometimes get it approved.

Investigate the requested app using web search (official developer docs first; community reports only for approval timing). Then output ONE JSON object and nothing else (no markdown fences).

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
"steps":[{"title":string (max 5 words),"caption":string (max 7 words, what to click),"detail":string,"who":"agent|you|either","activeTime":string (e.g. "2 min"),"waitAfter":string (e.g. "Instant" or "2-3 days"),"source":string?}],
"requirements":[{"text":string,"evidence":"sourced|unverified","source":string?}],
"blockers":[{"title":string,"detail":string,"whatToDo":string,"evidence":"sourced|unverified","source":string?}],
"agentCan":[string],"youMust":[string],"ifBlocked":string,"uncertain":[string],
"sources":[{"title":string,"url":string}]}`;

export type Emit = (e: { type: string; [k: string]: unknown }) => void;

export async function generateGuide(query: string, emit: Emit): Promise<GuideT> {
  const client = new Anthropic();
  const seen = new Set<string>();

  emit({ type: "status", message: `Researching ${query}…` });
  const stream = client.messages.stream({
    model: MODEL,
    max_tokens: 8000,
    system: SYSTEM,
    tools: [{ type: "web_search_20250305", name: "web_search", max_uses: 10 }],
    messages: [{ role: "user", content: `App to investigate (name or website): ${query}` }],
  });

  stream.on("contentBlock", (b) => {
    if (b.type === "server_tool_use") {
      const q = (b.input as { query?: string })?.query;
      if (q) emit({ type: "search", message: q });
    }
    if (b.type === "web_search_tool_result" && Array.isArray(b.content)) {
      for (const r of b.content) {
        if (r.type === "web_search_result") {
          seen.add(r.url);
          emit({ type: "source", message: r.title, url: r.url });
        }
      }
    }
  });

  const final = await stream.finalMessage();
  const text = final.content.flatMap((c) => (c.type === "text" ? [c.text] : [])).join("");
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start < 0 || end < 0) throw new Error("Agent did not return a guide. Try a more specific app name.");

  emit({ type: "status", message: "Checking claims against retrieved sources…" });
  const raw = JSON.parse(text.slice(start, end + 1));
  const enforced = enforceEvidence(raw, seen);
  const guide = Guide.parse({
    ...enforced,
    slug: slugify(raw.app || query),
    logo: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(String(raw.website || query).replace(/^https?:\/\//, "").split("/")[0])}&sz=128`,
    meta: { origin: "generated", generatedAt: new Date().toISOString(), model: MODEL, tested: false },
  });
  return guide;
}

/** Downgrade any "sourced" claim whose URL was not actually retrieved in this run. */
function enforceEvidence(g: any, seen: Set<string>) {
  let downgraded = 0;
  const fix = (o: any, key = "evidence") => {
    if (!o) return o;
    if (o[key] === "tested") o[key] = "unverified";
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
  return g;
}
