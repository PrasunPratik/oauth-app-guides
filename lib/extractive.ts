import { Guide, GuideT, slugify } from "./schema";
import { libraryGuides } from "./store";
import type { Emit } from "./generate";
import { lookup } from "node:dns/promises";
import net from "node:net";

// Keyless research agent: searches the web, opens the provider's own developer pages, and builds a guide only from
// sentences actually found on those pages. No LLM. Claims quoted from a fetched page are Sourced; everything else is Unverified.

const UA = "Mozilla/5.0 (compatible; oauth-guides-prototype)";
const SKIP = /(youtube|facebook|twitter|x\.com|linkedin|reddit|medium|quora|pinterest|stackoverflow|github\.com\/(?!.*docs)|freshworks|caylex)/i;
const DOC_HOST = /(developer|developers|docs|api|dev|apidocs|platform|partners?)\./i;

type Page = { url: string; title: string; text: string };

const PRIVATE = /^(10\.|127\.|169\.254\.|172\.(1[6-9]|2\d|3[01])\.|192\.168\.|0\.|::1|fc|fd|fe80)/i;
async function publicHost(host: string) {
  if (net.isIP(host) || host === "localhost" || !/^[a-z0-9]([a-z0-9-]*\.)+[a-z]{2,}$/i.test(host)) return false;
  try { return !(await lookup(host, { all: true })).some((a) => PRIVATE.test(a.address)); } catch { return false; }
}

async function get(url: string, ms = 8000): Promise<string | null> {
  try {
    if (!(await publicHost(new URL(url).hostname))) return null;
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

const BROWSER_UA = "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

async function searchPage(url: string, retried = false): Promise<string | null> {
  try {
    const r = await fetch(url, { headers: { "user-agent": BROWSER_UA, "accept-language": "en-US,en;q=0.9", accept: "text/html" }, signal: AbortSignal.timeout(8000) });
    if (r.status === 429 && !retried) { await new Promise((res) => setTimeout(res, 1500)); return searchPage(url, true); }
    return r.status === 200 ? await r.text() : null;
  } catch { return null; }
}

/** Web search without an API key: Brave's HTML results first, DuckDuckGo as a fallback (it answers some server traffic with a bot challenge). */
export async function search(q: string): Promise<string[]> {
  const out: string[] = [];
  const brave = await searchPage(`https://search.brave.com/search?q=${encodeURIComponent(q)}&source=web`);
  for (const m of (brave || "").matchAll(/<a href="(https?:\/\/[^"]+)"[^>]*class="[^"]*\btitle\b[^"]*"/g)) out.push(m[1].replace(/&amp;/g, "&"));
  if (out.length === 0) {
    const ddg = await searchPage(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`);
    for (const m of (ddg || "").matchAll(/class="result__a" href="([^"]+)"/g)) {
      const u = m[1].match(/uddg=([^&]+)/);
      out.push(u ? decodeURIComponent(u[1]) : m[1]);
    }
  }
  return [...new Set(out.filter((url) => /^https?:\/\//.test(url) && !SKIP.test(url)))];
}

async function guessHosts(q: string): Promise<string[]> {
  const host = q.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0];
  const name = (host.includes(".") ? host.split(".")[0] : host).replace(/[^a-z0-9-]/g, "");
  const bases = host.includes(".") ? [host] : ["com", "io", "app"].map((t) => `${name}.${t}`);
  const out: string[] = [];
  await Promise.all(bases.map(async (b) => {
    if (!(await publicHost(b))) return;
    out.push(`https://developers.${b}`, `https://developer.${b}`, `https://docs.${b}`, `https://${b}/developers`, `https://${b}/docs`);
  }));
  // keep order stable: .com first
  return out.sort((x, y) => Number(y.includes(".com")) - Number(x.includes(".com")));
}

const clean = (t: string) => t.replace(/\s+([.,;:!?)])/g, "$1").replace(/\.(\s*\.)+/g, ".").replace(/\s+/g, " ").trim();
const NOISE = /(learn more|sign up|get started|contact (us|sales)|cookie|subscribe|log ?in|pricing|integrate with|keep teams|webinar)/i;
const sentences = (t: string) =>
  t.split(/(?<=[.!?])\s+(?=[A-Z0-9"'(])/).map(clean).filter((x) => x.length > 40 && x.length < 240 && !NOISE.test(x) && /^[A-Z("']/.test(x));
const TIMEWORD = /\b(\d+\s*(?:-|–|to)\s*\d+|\d+)\s*(business\s+|working\s+)?(days?|weeks?|months?)\b/i;
const LINKS = /(oauth|authori[sz]|authenticat|getting-?started|app-?review|review|publish|marketplace|scopes?|register|create-?app|apps?\b)/i;

function links(html: string, base: string) {
  const out: { url: string; score: number }[] = [];
  const host = new URL(base).host;
  for (const m of html.matchAll(/<a\s[^>]*href="([^"#]+)"[^>]*>([\s\S]{0,120}?)<\/a>/gi)) {
    try {
      const u = new URL(m[1], base);
      if (u.host !== host || !/^https?:$/.test(u.protocol) || /\.(png|jpe?g|svg|pdf|zip)$/i.test(u.pathname)) continue;
      const hay = `${u.pathname} ${m[2].replace(/<[^>]+>/g, " ")}`;
      if (!LINKS.test(hay)) continue;
      out.push({ url: u.origin + u.pathname, score: (/oauth|authori[sz]/i.test(hay) ? 3 : 0) + (/review|publish|marketplace/i.test(hay) ? 2 : 0) + (/scope|register|create/i.test(hay) ? 1 : 0) });
    } catch {}
  }
  return out.sort((x, y) => y.score - x.score);
}

export async function extractGuide(query: string, emit: Emit): Promise<GuideT> {
  const t0 = Date.now();
  let q = query.trim();
  if (/^https?:\/\//i.test(q)) { try { q = new URL(q).host; } catch {} }
  const name = q.replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0].replace(/\.[a-z]{2,6}$/, "").split(".").pop() || "";
  const key = name.toLowerCase().replace(/[^a-z0-9]/g, "");
  if (!/[a-z]/i.test(name) || key.length < 3 || q.length > 80) throw new Error("Enter an app name or website, for example HubSpot or hubspot.com.");
  const display = name.replace(/\b\w/g, (c) => c.toUpperCase());
  emit({ type: "status", message: `Researching ${q}…` });

  const searches = [`${q} OAuth app create developer docs`, `${q} OAuth app review approval requirements`];
  const urls: string[] = [];
  for (const sq of searches) { emit({ type: "search", message: sq }); urls.push(...(await search(sq))); }
  const hostOk = (u: string) => { try { return new URL(u).host.toLowerCase().replace(/[^a-z0-9.]/g, "").includes(key); } catch { return false; } };
  const hits = urls.filter(hostOk);
  const queue: string[] = [...new Set([...hits, ...(hits.length ? [] : await guessHosts(q))])];
  const pages: Page[] = [];
  const tried = new Set<string>();
  const MAX = 7;
  while (queue.length && pages.length < MAX && tried.size < 14 && Date.now() - t0 < 40000) {
    const u = queue.shift()!;
    if (tried.has(u)) continue;
    tried.add(u);
    emit({ type: "fetch", message: u });
    const html = await get(u);
    if (!html) continue;
    const { title, text } = toText(html);
    if (text.length < 400) continue;
    pages.push({ url: u, title: title || u, text });
    emit({ type: "source", message: `Opened ${title || u}`, url: u });
    if (pages.length <= 3) for (const l of links(html, u).slice(0, 4)) if (!tried.has(l.url)) queue.push(l.url);
  }
  // Search can be blocked or return little. Probe the usual OAuth doc paths on the provider's own developer hosts.
  if (!pages.some((p) => hostOk(p.url) && /oauth/i.test(p.text)) && Date.now() - t0 < 45000) {
    const origins = [...new Set(pages.filter((p) => hostOk(p.url)).map((p) => new URL(p.url).origin))].slice(0, 3);
    const PATHS = ["/docs/oauth", "/docs/authentication", "/docs/authorization", "/oauth", "/authentication", "/docs/getting-started", "/docs/oauth2", "/guides/oauth", "/docs/api/oauth"];
    await Promise.all(origins.flatMap((o) => PATHS.map(async (path) => {
      const u = o + path;
      if (tried.has(u)) return;
      tried.add(u);
      const html = await get(u, 6000);
      if (!html) return;
      const { title, text } = toText(html);
      if (text.length < 400 || !/oauth/i.test(text)) return;
      pages.push({ url: u, title: title || u, text });
      emit({ type: "source", message: `Opened ${title || u}`, url: u });
    })));
  }
  const named = pages.filter((p) => hostOk(p.url) || p.title.toLowerCase().replace(/[^a-z0-9]/g, "").includes(key));
  if (named.length === 0 && hits.length > 0) throw new Error(`We found ${display}'s developer site but could not read its pages from our server (it may block automated access or load content with scripts). Try another docs address for it.`);
  if (named.length === 0) throw new Error(`We could not find developer pages for "${q}". Try its website, for example ${key}.com.`);
  if (!named.some((p) => /oauth/i.test(p.text))) throw new Error(`Quick scan could not reach ${display}'s OAuth docs (they may be behind a login or built with scripts). Try pasting its developer-docs address, for example developers.${key}.com.`);
  pages.splice(0, pages.length, ...named);

  // Drop pages that are clearly not about OAuth setup, then prefer the page whose address matches the step.
  const NOISE_PATH = /(embed|release-?notes|changelog|cheat-?sheet|mobile-apps|activity-reports|webhooks?\b|blog|pricing|status)/i;
  const onTopic = pages.filter((p) => !NOISE_PATH.test(new URL(p.url).pathname) && (/(oauth|auth|scope|app|register|getting-started|review|publish)/i.test(new URL(p.url).pathname) || (p.text.match(/oauth/gi) || []).length >= 3));
  const readPages = onTopic.length ? onTopic : pages;
  const BAD = /\b(where you can|configure webhooks|disclose|MCP|llms\.txt|Dynamic Client Registration|DCR|do not need to|don.t need to|you don.t have to|query parameters?|token metadata|docs index)\b/i;
  const pick = (re: RegExp, max = 2, also?: RegExp, urlRe?: RegExp) => {
    const hits: { s: string; p: Page }[] = [];
    const ordered = urlRe ? [...readPages].sort((a, b) => Number(urlRe.test(b.url)) - Number(urlRe.test(a.url))) : readPages;
    for (const p of ordered) for (const sn of sentences(p.text)) if (re.test(sn) && !BAD.test(sn) && (!also || also.test(sn)) && !hits.some((h) => h.s === sn)) hits.push({ s: sn, p });
    return hits.slice(0, max);
  };
  const create = pick(/\b(register|create)\b[^.]{0,30}\b(oauth\s+)?(app|application|integration)\b/i, 2, undefined, /(creat|regist|getting-started|oauth)/i);
  const redirect = pick(/redirect\s*(uri|url)|callback\s*(uri|url)/i, 2, /(oauth|auth|register|authoriz|callback|redirect)/i, /(oauth|regist|creat|authoriz)/i);
  const scopes = pick(/\bscopes?\b/i, 2, /(request|specify|select|choose|grant|permission|define|limit|determine)/i, /scope/i);
  const review = pick(/(app\s+(review|approval|verification)|submit\s+(your\s+)?(app|application|integration)\s+for|oauth\s+verification|verified\s+(app|application)|security\s+(assessment|review)|certification\s+(process|program)|marketplace\s+(review|submission))/i, 3);
  const timed = pick(TIMEWORD, 2, /(review|approval|verification|certification|submission)/i);

  const reviewNeeded = review.some((r) => /\b(must|required|requires?|need)\b/i.test(r.s));
  const heavy = timed.some((t) => /(weeks?|months?)/i.test(t.s)) || (reviewNeeded && readPages.some((p) => /(security\s+assessment|penetration\s+test)/i.test(p.text)));
  const difficulty: GuideT["difficulty"] = heavy ? "hard" : "medium";
  const wait = timed[0] ? (timed[0].s.match(TIMEWORD)?.[0] ?? "Not published") : "Not published";
  const reviewTag: GuideT["quick"]["review"] = reviewNeeded ? "Required" : review.length ? "Optional" : "Unknown";

  const first = readPages.find((p) => /(oauth|auth)/i.test(new URL(p.url).pathname)) ?? readPages[0];
  const found = (h?: { s: string; p: Page }) => (h ? { source: h.p.url, url: h.p.url, verified: "sourced" as const } : { verified: "unverified" as const });
  const steps = [
    { title: "Open the developer docs", caption: "Start at the provider's docs", detail: `${new URL(first.url).host} is the provider's own documentation. Its OAuth pages are listed under Sources.`, who: "agent", waitAfter: "Instant", url: first.url, source: first.url, verified: "sourced" as const },
    { title: "Create the app", caption: "Create or register an app", detail: create[0]?.s ?? `Look for a "create app" or "register application" option in ${display}'s developer console. No matching sentence was found on the pages read.`, who: "you", waitAfter: "Instant", ...found(create[0]) },
    { title: "Add the redirect URI", caption: "Set redirect / callback URL", detail: redirect[0]?.s ?? "Register the exact redirect URI your integration uses. No matching sentence was found on the pages read.", who: "you", waitAfter: "Instant", ...found(redirect[0]) },
    { title: "Choose scopes", caption: "Pick the narrowest scopes", detail: scopes[0]?.s ?? "Request only the permissions you need. No matching sentence was found on the pages read.", who: "you", waitAfter: "Instant", ...found(scopes[0]) },
    ...(review.length ? [{ title: "Submit for review", caption: "Review step mentioned", detail: review[0].s, who: "you", waitAfter: timed[0] ? wait : "Not published", ...found(review[0]) }] : []),
  ];

  const claim = (h: { s: string; p: Page }) => ({ text: h.s, evidence: "sourced" as const, source: h.p.url });
  const raw = {
    app: display, website: new URL(first.url).host.replace(/^(www|developers?|docs)\./, ""), category: "Quick scan",
    summary: `A quick scan of ${readPages.length} page(s) from ${display}'s own documentation. Sentences were extracted by keyword, not written by a model.`,
    headline: heavy ? "Heavy review signals found. Plan for a wait." : review.length ? "A review step is mentioned. Confirm on the cited page whether it applies to you." : "Review and approval time not stated on the pages read.",
    quick: { setup: "Unknown", wait: wait.slice(0, 14), review: reviewTag }, difficulty,
    difficultyWhy: heavy ? "The pages mention a security assessment, invite-only access or a wait of weeks." : "Provisional: a quick scan cannot rate this with confidence, so it defaults to Medium. Confirm on the cited pages.",
    timeEstimate: { setup: "Unknown", approval: timed[0] ? wait : "Not published", approvalEvidence: timed[0] ? "sourced" : "unverified" },
    needsApproval: reviewTag === "Required" || reviewTag === "Optional", steps,
    requirements: [...create.slice(0, 1), ...redirect.slice(0, 1), ...scopes.slice(0, 1), ...review.slice(0, 2)].map(claim),
    blockers: review.slice(0, 2).map((r) => ({ title: "Review or verification", detail: r.s, whatToDo: "Read that page fully before you submit.", evidence: "sourced" as const, source: r.p.url })),
    agentCan: ["Open the provider's docs and developer console", "Fill in the app form with the redirect URI and scopes from this guide once you are signed in", "Keep the client ID and secret in your secret store"],
    youMust: ["Sign in to the provider", "Create the app, accept the terms and submit any review yourself"],
    ifBlocked: "Open the cited pages for the exact rules, then contact the provider's developer support.",
    uncertain: [
      "A quick scan: sentences were picked by keyword with no AI model, so it can miss or misread rules.",
      ...(review.length ? [] : ["No review or verification step was found. That is not proof there is none."]),
      ...(timed[0] ? [] : ["No approval time was found on the pages read."]),
      "Setup time is unknown. Nothing was tested on a real account.",
    ],
    sources: readPages.map((p) => ({ title: p.title.slice(0, 90), url: p.url })),
  };
  const taken = new Set(libraryGuides().map((g) => g.slug));
  const base = slugify(display) || `app-${Date.now().toString(36)}`;
  const parsed = Guide.safeParse({
    ...raw, slug: taken.has(base) ? `${base}-guide` : base,
    logo: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(raw.website)}&sz=128`,
    meta: { origin: "generated", generatedAt: new Date().toISOString(), model: "keyless extractor", tested: false, trace: { searches, read: readPages.map((p) => ({ title: p.title.slice(0, 90), url: p.url })), downgraded: 0, fetchedPages: pages.length, searchOnly: false } },
  });
  if (!parsed.success) throw new Error("Could not build a guide from those pages. Try the app's website, for example acme.com.");
  return parsed.data;
}
