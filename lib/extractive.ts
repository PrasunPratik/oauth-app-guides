import { Guide, GuideT, slugify } from "./schema";
import { libraryGuides } from "./store";
import type { Emit } from "./generate";

// Keyless research agent: searches the web, opens the provider's own developer pages, and builds a guide only from
// sentences actually found on those pages. No LLM. Claims quoted from a fetched page are Sourced; everything else is Unverified.

const UA = "Mozilla/5.0 (compatible; oauth-guides-prototype)";
const SKIP = /(youtube|facebook|twitter|x\.com|linkedin|reddit|medium|quora|pinterest|stackoverflow|github\.com\/(?!.*docs)|freshworks|caylex)/i;
const DOC_HOST = /(developer|developers|docs|api|dev|apidocs|platform|partners?)\./i;

type Page = { url: string; title: string; text: string };

async function get(url: string, ms = 8000): Promise<string | null> {
  try {
    const r = await fetch(url, { headers: { "user-agent": UA, accept: "text/html" }, signal: AbortSignal.timeout(ms), redirect: "follow" });
    if (!r.ok || !(r.headers.get("content-type") || "").includes("html")) return null;
    return (await r.text()).slice(0, 600_000);
  } catch { return null; }
}

function toText(html: string) {
  const title = (html.match(/<title[^>]*>([^<]*)/i)?.[1] || "").replace(/&amp;/g, "&").replace(/&#39;/g, "'").replace(/\s+/g, " ").trim();
  const body = html
    .replace(/<(script|style|noscript|svg|nav|footer|header)[\s\S]*?<\/\1>/gi, " ")
    .replace(/<\/(p|li|h[1-6]|div|tr|br)>/gi, ". ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;|&#160;/g, " ").replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCharCode(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCharCode(+d))
    .replace(/&amp;/g, "&").replace(/&rsquo;|&lsquo;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, "<").replace(/&gt;/g, ">")
    .replace(/\s+/g, " ");
  return { title, text: body };
}

async function search(q: string): Promise<string[]> {
  const html = await get(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, 10000);
  if (!html) return [];
  const out: string[] = [];
  for (const m of html.matchAll(/class="result__a" href="([^"]+)"/g)) {
    const u = m[1].match(/uddg=([^&]+)/);
    const url = u ? decodeURIComponent(u[1]) : m[1];
    if (/^https?:\/\//.test(url) && !SKIP.test(url)) out.push(url);
  }
  return [...new Set(out)];
}

function guessHosts(q: string): string[] {
  const host = q.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0];
  const name = host.includes(".") ? host.split(".")[0] : host.replace(/[^a-z0-9]/g, "");
  const base = host.includes(".") ? host : `${name}.com`;
  return [`https://developers.${base}`, `https://developer.${base}`, `https://docs.${base}`, `https://${base}/developers`, `https://${base}/docs`];
}

const sentences = (t: string) => t.replace(/\.\s*\./g, ".").split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).map((s) => s.trim()).filter((s) => s.length > 30 && s.length < 260);

export async function extractGuide(query: string, emit: Emit): Promise<GuideT> {
  const q = query.trim();
  emit({ type: "status", message: `Researching ${q}…` });
  const name = q.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0].replace(/\.[a-z]{2,6}$/, "");
  const display = name.replace(/\b\w/g, (c) => c.toUpperCase());

  const searches = [`${q} OAuth app create developer docs`, `${q} OAuth app review approval requirements`];
  const urls: string[] = [];
  for (const s of searches) {
    emit({ type: "search", message: s });
    urls.push(...(await search(s)));
  }
  let cands = [...new Set(urls)];
  // Prefer official-looking developer hosts that mention the app.
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  cands.sort((a, b) => Number(DOC_HOST.test(new URL(b).host) && new URL(b).host.includes(key)) - Number(DOC_HOST.test(new URL(a).host) && new URL(a).host.includes(key)));
  const own = cands.filter((u) => new URL(u).host.includes(key));
  const notHelp = (u: string) => !/^(help|support|community|answers|forum|forums)\./i.test(new URL(u).host);
  cands = (own.length ? own.filter(notHelp).concat(own.filter((u) => !notHelp(u))) : cands.filter((u) => DOC_HOST.test(new URL(u).host))).slice(0, 6);
  if (cands.length === 0) cands = guessHosts(q);

  const pages: Page[] = [];
  for (const u of cands) {
    if (pages.length >= 5) break;
    emit({ type: "fetch", message: u });
    const html = await get(u);
    if (!html) continue;
    const { title, text } = toText(html);
    if (text.length < 400) continue;
    pages.push({ url: u, title: title || u, text });
    emit({ type: "source", message: `Opened ${title || u}`, url: u });
  }
  if (pages.length === 0) throw new Error("Could not open any developer pages for that app. Try its website, for example acme.com.");

  const pick = (re: RegExp, max = 2, also?: RegExp) => {
    const hits: { s: string; p: Page }[] = [];
    for (const p of pages) for (const s of sentences(p.text)) if (re.test(s) && (!also || also.test(s)) && !hits.some((h) => h.s === s)) hits.push({ s, p });
    return hits.slice(0, max);
  };
  const create = pick(/(create|register|add)\s+(an?\s+|your\s+)?(new\s+)?(oauth\s+)?(app|application|integration)/i);
  const redirect = pick(/redirect\s*(uri|url)|callback\s*(uri|url)/i);
  const scopes = pick(/\bscopes?\b/i, 2);
  const review = pick(/(app\s+(review|approval|verification)|(review|verify|verification\s+of)\s+(of\s+)?(your|the)\s+(app|application|integration)|submit\s+(your\s+)?(app|application|integration)|oauth\s+verification|verified\s+(app|application)|security\s+(assessment|review)|certification|marketplace\s+(listing|review|submission))/i, 3);
  const timed = pick(/\b(\d+\s*(?:-|–|to)\s*\d+|\d+)\s*(business\s+|working\s+)?(days?|weeks?|months?)\b/i, 2, /(review|approval|verification|certification|submission)/i);
  const hasOAuth = pages.some((p) => /oauth/i.test(p.text));

  const reviewNeeded = review.length > 0 && review.some((r) => /(must|required|require|need)/i.test(r.s));
  const heavy = pages.some((p) => /(security\s+assessment|penetration\s+test|invite[- ]only|by\s+invitation)/i.test(p.text)) || timed.some((t) => /(weeks?|months?)/i.test(t.s));
  const evidence = hasOAuth && (create.length > 0 || redirect.length > 0);
  const difficulty: GuideT["difficulty"] = heavy ? "hard" : reviewNeeded || review.length > 0 ? "medium" : evidence && review.length === 0 ? "easy" : "medium";
  const wait = timed[0] ? (timed[0].s.match(/\b(\d+\s*(?:-|–|to)\s*\d+|\d+)\s*(business\s+|working\s+)?(days?|weeks?|months?)\b/i)?.[0] ?? "See docs") : "Not published";
  const reviewTag: GuideT["quick"]["review"] = reviewNeeded ? "Required" : review.length ? "Optional" : "None";

  const src = (h?: { p: Page }) => (h ? { source: h.p.url, verified: "sourced" as const } : { verified: "unverified" as const });
  const first = pages[0];
  const steps = [
    { title: "Find the developer portal", caption: "Open the developer docs", detail: `Start at ${new URL(first.url).host}, the provider's own documentation.`, who: "you", activeTime: "~2 min", waitAfter: "Instant", url: first.url, ...src({ p: first }) },
    { title: "Create the app", caption: "Create or register an app", detail: create[0]?.s ?? `Look for a "create app" or "register application" option in ${display}'s developer console.`, who: "you", activeTime: "~10 min", waitAfter: "Instant", ...src(create[0]), ...(create[0] ? { url: create[0].p.url } : {}) },
    { title: "Add the redirect URI", caption: "Set redirect / callback URL", detail: redirect[0]?.s ?? "Register the exact redirect URI your integration uses; providers reject mismatches.", who: "you", activeTime: "~2 min", waitAfter: "Instant", ...src(redirect[0]), ...(redirect[0] ? { url: redirect[0].p.url } : {}) },
    { title: "Choose scopes", caption: "Pick the narrowest scopes", detail: scopes[0]?.s ?? "Request only the permissions you need; broad scopes often trigger review.", who: "you", activeTime: "~5 min", waitAfter: "Instant", ...src(scopes[0]), ...(scopes[0] ? { url: scopes[0].p.url } : {}) },
    ...(review.length ? [{ title: "Submit for review", caption: "Request approval if needed", detail: review[0].s, who: "you", activeTime: "~30 min", waitAfter: timed[0] ? wait : "Not published", ...src(review[0]), url: review[0].p.url }] : []),
  ];

  const claim = (h: { s: string; p: Page }) => ({ text: h.s, evidence: "sourced" as const, source: h.p.url });
  const raw = {
    app: display, website: new URL(first.url).host.replace(/^(www|developers?|docs)\./, ""), category: "Generated",
    summary: `Built from ${pages.length} page(s) of ${display}'s own documentation by sentence extraction.`,
    headline: !evidence ? "First pass only. Little OAuth detail found." : heavy ? "Heavy review signals found. Plan for a wait." : review.length ? "Self-serve, with a review step mentioned." : "Looks self-serve. No review step found.",
    quick: { setup: "~20 min", wait: wait.slice(0, 14), review: reviewTag }, difficulty,
    difficultyWhy: evidence ? "Rated by the written rubric from sentences found on the pages read. A first pass: confirm on the cited pages." : "Too little OAuth detail was found to rate with confidence. Defaulted to Medium: confirm on the cited pages.",
    timeEstimate: { setup: "~20 min (estimate)", approval: timed[0] ? wait : "Not published", approvalEvidence: timed[0] ? "sourced" : "unverified" },
    needsApproval: reviewTag !== "None", steps,
    requirements: [...create.slice(0, 1), ...redirect.slice(0, 1), ...scopes.slice(0, 1), ...review.slice(0, 2)].map(claim),
    blockers: review.slice(0, 2).map((r) => ({ title: "Review or verification", detail: r.s, whatToDo: "Read that page fully before you submit.", evidence: "sourced" as const, source: r.p.url })),
    agentCan: ["Open the developer pages and pull out the relevant rules", "Draft the review text and redirect URI list"],
    youMust: ["Sign in to the provider", "Create the app and submit any review yourself"],
    ifBlocked: "Open the cited pages for the exact rules, then contact the provider's developer support.",
    uncertain: [
      "Built without an AI model: sentences were extracted from pages by keyword, so it can miss or misread rules.",
      ...(hasOAuth ? [] : ["No page mentioning OAuth was found among the pages opened."]),
      ...(timed[0] ? [] : ["No approval time was found on the pages read."]),
      "Setup times are estimates. Nothing was tested on a real account.",
    ],
    sources: pages.map((p) => ({ title: p.title.slice(0, 90), url: p.url })),
  };
  const taken = new Set(libraryGuides().map((g) => g.slug));
  const base = slugify(display) || `app-${Date.now().toString(36)}`;
  const parsed = Guide.safeParse({
    ...raw, slug: taken.has(base) ? `${base}-guide` : base,
    logo: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(raw.website)}&sz=128`,
    meta: { origin: "generated", generatedAt: new Date().toISOString(), model: "keyless extractor", tested: false, trace: { searches, read: pages.map((p) => ({ title: p.title.slice(0, 90), url: p.url })), downgraded: 0, fetchedPages: pages.length, searchOnly: false } },
  });
  if (!parsed.success) throw new Error("Could not build a guide from those pages. Try the app's website, for example acme.com.");
  return parsed.data;
}
