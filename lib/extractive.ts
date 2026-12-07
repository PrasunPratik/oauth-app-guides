import { Guide, GuideT, slugify } from "./schema";
import { libraryGuides } from "./store";
import type { Emit } from "./generate";
import { lookup } from "node:dns/promises";
import net from "node:net";

// Keyless research agent: searches the web, opens the provider's own developer pages, and builds a guide only from
// sentences actually found on those pages. No LLM. Claims quoted from a fetched page are Sourced; everything else is Unverified.

const UA = "Mozilla/5.0 (compatible; oauth-guides-prototype)";
// Products whose developer docs live under a parent company's developer site.
const PARENT: Record<string, string> = {
  quickbooks: "intuit", instagram: "facebook", whatsapp: "facebook", messenger: "facebook", threads: "facebook", meta: "facebook",
  trello: "atlassian", jira: "atlassian", confluence: "atlassian", bitbucket: "atlassian", azure: "microsoft", outlook: "microsoft", teams: "microsoft",
  onedrive: "microsoft", sharepoint: "microsoft", youtube: "google", gmail: "google", firebase: "google", heroku: "salesforce",
};
// Big platforms that host many products' docs on one site; a path naming the product counts as that product's own page.
const PLATFORM_DOCS = /^(learn\.microsoft\.com|docs\.aws\.amazon\.com|cloud\.google\.com|developers\.google\.com|developer\.atlassian\.com|developers\.facebook\.com|developer\.apple\.com|developer\.salesforce\.com|developer\.intuit\.com|developer\.adobe\.com|developer\.oracle\.com|docs\.oracle\.com|developer\.ibm\.com|developer\.zoho\.com|developer\.yahoo\.com)$/i;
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
    return (await r.text()).slice(0, 2_500_000);
  } catch { return null; }
}

// Some docs sites build their pages with JavaScript, so a plain fetch gets an empty shell. For those, ask a public
// page-rendering reader (r.jina.ai, free, no key) for the text. Only the public docs URL is sent. Capped per run.
async function rendered(url: string): Promise<{ title: string; text: string } | null> {
  try {
    if (!(await publicHost(new URL(url).hostname))) return null;
    const r = await fetch(`https://r.jina.ai/${url}`, { headers: { "X-Return-Format": "text", accept: "text/plain" }, signal: AbortSignal.timeout(15000) });
    if (!r.ok) return null;
    const text = (await r.text()).replace(/\s+/g, " ").slice(0, 200_000);
    const title = text.match(/^Title:\s*([^\n]{1,120}?)\s+URL Source:/)?.[1] ?? "";
    return text.length > 400 ? { title, text: text.replace(/\n+/g, ". ") } : null;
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
  // Servers (like Vercel's) are often blocked by both. Ask the public page reader to fetch the DuckDuckGo results
  // instead: it only receives the search words (app name + "OAuth app ..."), nothing about the visitor.
  if (out.length === 0) {
    try {
      const r = await fetch(`https://r.jina.ai/https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, { headers: { accept: "text/plain" }, signal: AbortSignal.timeout(15000) });
      const t = r.ok ? await r.text() : "";
      for (const m of t.matchAll(/uddg=([^&)\s]+)/g)) { try { out.push(decodeURIComponent(m[1])); } catch {} }
    } catch {}
  }
  // No site filter here: the caller keeps only the provider's own pages, so Reddit or Facebook still work as the app itself.
  return [...new Set(out.filter((url) => /^https?:\/\//.test(url)))];
}

async function guessHosts(q: string): Promise<string[]> {
  const host = q.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0];
  const name = (host.includes(".") ? host.split(".")[0] : host).replace(/[^a-z0-9-]/g, "");
  const bases = host.includes(".") ? [host] : ["com", "io", "app", "co", "tv", "ai", "dev"].map((t) => `${name}.${t}`);
  const out: string[] = [];
  await Promise.all(bases.map(async (b) => {
    if (!(await publicHost(b))) return;
    out.push(`https://developers.${b}`, `https://developer.${b}`, `https://dev.${b}`, `https://docs.${b}`, `https://${b}/developers`, `https://${b}/docs`);
  }));
  // keep order stable: .com first
  return out.sort((x, y) => Number(y.includes(".com")) - Number(x.includes(".com")));
}

const clean = (t: string) => t.replace(/(\w)\. (com|io|net|org|dev|app|co)\b/g, "$1.$2").replace(/(\w)\. ([a-z0-9-]+\.(?:com|io|net|org|dev|app|co)\b)/g, "$1.$2").replace(/ _ /g, "_").replace(/\s+([.,;:!?)])/g, "$1").replace(/\.(\s*\.)+/g, ".").replace(/\s+/g, " ").trim();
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

  const searches = [`${q} OAuth app create developer docs`, `${q} API OAuth 2.0 authorization client id`, `${q} OAuth app review approval requirements`];
  const urls: string[] = [];
  for (const sq of searches) { emit({ type: "search", message: sq }); urls.push(...(await search(sq))); }
  // Whole-word match on host labels or path segments, so "box" does not match "dropboxapi" and "Azure DevOps"
  // matches /azure/devops/. A label may extend the name (asanaapi), never sit inside another word.
  const named2 = (parts: string[], k = key) => {
    const p = parts.map((s) => s.replace(/[^a-z0-9]/g, "")).filter(Boolean);
    return p.some((s, i) => s === k || (s.startsWith(k) && /^(api|app|apps|dev|developers?|docs|hq|inc|corp)$/.test(s.slice(k.length))) || s + (p[i + 1] || "") === k || s + (p[i + 1] || "") + (p[i + 2] || "") === k);
  };
  const parent = PARENT[key];
  // A provider's own page: its name (or its parent company's) is in the host, like developers.asana.com or
  // developer.intuit.com for QuickBooks; or it is a product page on a big platform's docs site whose path names it
  // (learn.microsoft.com/azure/devops/...). Third-party sites that only mention the app in a path do not count.
  const hostOk = (u: string) => {
    try {
      const x = new URL(u);
      const labels = x.host.toLowerCase().split(/[.-]/);
      if (named2(labels) || (parent && named2(labels, parent))) return true;
      // A product with a known parent only counts its parent's docs (Confluence on Atlassian, not on AWS).
      return PLATFORM_DOCS.test(x.host) && (!parent || labels.includes(parent)) && named2(x.pathname.toLowerCase().split(/[/_-]/));
    } catch { return false; }
  };
  // Developer and OAuth pages first; help-centre, blog and sales pages (often about other kinds of "approval") last.
  const score = (u: string) => {
    try {
      const x = new URL(u), h = x.host, pth = x.pathname.toLowerCase();
      return (/oauth|authori[sz]|authenticat/.test(pth) ? 4 : 0) + (/^(developers?|dev|docs|api)\./.test(h) || /\/(developers?|docs|api|reference)\b/.test(pth) ? 2 : 0)
        - (/^(support|help|community|learn|blog)\./.test(h) || /\/(blog|post|contact|sales|pricing|enterprise|help|articles|studio)\b/.test(pth) ? 4 : 0);
    } catch { return -9; }
  };
  const hits = [...new Set(urls.filter(hostOk))].sort((a, b) => score(b) - score(a));
  const queue: string[] = [...new Set([...hits, ...(hits.length ? [] : await guessHosts(q))])];
  const pages: Page[] = [];
  const tried = new Set<string>();
  const MAX = 7;
  let renders = 0;
  while (queue.length && pages.length < MAX && tried.size < 14 && Date.now() - t0 < 40000) {
    const u = queue.shift()!;
    if (tried.has(u)) continue;
    tried.add(u);
    emit({ type: "fetch", message: u });
    const html = await get(u);
    let { title, text } = html ? toText(html) : { title: "", text: "" };
    // Empty shell or blocked: retry through the page renderer, for the provider's own pages only.
    if ((text.length < 400 || !/oauth|authori[sz]/i.test(text)) && renders < 4 && hostOk(u) && Date.now() - t0 < 35000) {
      renders++;
      const r = await rendered(u);
      if (r && r.text.length > text.length) { text = r.text; title = r.title || title; emit({ type: "status", message: `Rendered ${u} (built with scripts)` }); }
    }
    if (text.length < 400) continue;
    pages.push({ url: u, title: title || u, text });
    emit({ type: "source", message: `Opened ${title || u}`, url: u });
    // A guessed developer host answered: stop trying the other guesses and follow this site's own links.
    if (!hits.length) { const o = new URL(u).origin; for (let i = queue.length - 1; i >= 0; i--) if (new URL(queue[i]).origin !== o) queue.splice(i, 1); }
    if (html && pages.length <= 3) for (const l of links(html, u).slice(0, 4)) if (!tried.has(l.url)) queue.push(l.url);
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
  const named = pages.filter((p) => hostOk(p.url));
  if (named.length === 0 && hits.length > 0) throw new Error(`We found ${display}'s developer site but could not read its pages from our server (it may block automated access or load content with scripts). Try another docs address for it.`);
  if (named.length === 0) throw new Error(`We could not find developer pages for "${q}". Try its website, for example ${key}.com.`);
  if (!named.some((p) => /oauth/i.test(p.text))) throw new Error(`Quick scan could not reach ${display}'s OAuth docs (they may be behind a login or built with scripts). Try pasting the address of its OAuth or developer docs page instead of the name.`);
  pages.splice(0, pages.length, ...named);

  // Drop pages that are clearly not about OAuth setup, then prefer the page whose address matches the step.
  const NOISE_PATH = /(embed|release-?notes|changelog|cheat-?sheet|mobile-apps|activity-reports|webhooks?\b|blog|pricing|status)/i;
  const AUTH_TEXT = /\b(oauth|client[ _-]?id|client[ _-]?secret|app[ _-]?(id|secret)|redirect (uri|url)|callback url|authori[sz]ation code|access token)\b/i;
  const onTopic = pages.filter((p) => !NOISE_PATH.test(new URL(p.url).pathname) && AUTH_TEXT.test(p.text) && (/(^|[/_-])(oauth2?|auth|authentication|authori[sz]ation|scopes?|apps?|register|getting-started|get-started|review|publish|create-an-app|connected-apps)([/_.-]|$)/i.test(new URL(p.url).pathname) || (p.text.match(/oauth/gi) || []).length >= 3));
  if (!onTopic.length) throw new Error(`Quick scan could not reach ${display}'s OAuth docs (they may be behind a login or built with scripts). Try pasting the address of its OAuth or developer docs page instead of the name.`);
  // Main developer site first; old Server / Data Center / legacy docs last.
  const rank = (p: Page) => { const u = new URL(p.url); return (/^(developers?|docs|dev|api)\./i.test(u.host) ? 2 : 0) - (/\/(server|data-?center|legacy|deprecated)\//i.test(u.pathname) ? 3 : 0); };
  const readPages = [...onTopic].sort((a, b) => rank(b) - rank(a));
  // Also drops table rows flattened into text ("Param Required Description. client_id yes ...").
  const TABLE = /\b(param(eter)?|name|field)\s+(type\s+)?(required|description)\b|\b(yes|no)\s+(from|must|the)\b.*\b(yes|no)\b/i;
  const BAD = /\b(where you can|configure webhooks|disclose|MCP|llms\.txt|Dynamic Client Registration|DCR|do not need to|don.t need to|you don.t have to|query parameters?|token metadata|docs index)\b/i;
  const pick = (re: RegExp, max = 2, also?: RegExp, urlRe?: RegExp) => {
    const hits: { s: string; p: Page }[] = [];
    const ordered = urlRe ? [...readPages].sort((a, b) => Number(urlRe.test(b.url)) - Number(urlRe.test(a.url))) : readPages;
    for (const p of ordered) for (const sn of sentences(p.text)) if (re.test(sn) && !BAD.test(sn) && !TABLE.test(sn) && (!also || also.test(sn)) && !hits.some((h) => h.s === sn)) hits.push({ s: sn, p });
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
  const wait = timed[0] ? (timed[0].s.match(TIMEWORD)?.[0] ?? "Not published") : review.length ? "Not published" : "None found";
  const reviewTag: GuideT["quick"]["review"] = reviewNeeded ? "Required" : review.length ? "Optional" : "Unknown";

  const first = readPages.find((p) => rank(p) >= 2 && /(oauth|auth)/i.test(new URL(p.url).pathname)) ?? readPages.find((p) => /(oauth|auth)/i.test(new URL(p.url).pathname)) ?? readPages[0];
  const found = (h?: { s: string; p: Page }) => (h ? { source: h.p.url, url: h.p.url, verified: "sourced" as const } : { verified: "unverified" as const });
  const steps = [
    { title: "Open the developer docs", caption: "Open the developer docs", activeTime: "~2 min", detail: `${new URL(first.url).host} is the provider's own documentation. Its OAuth pages are listed under Sources.`, who: "agent", waitAfter: "Instant", url: first.url, source: first.url, verified: "sourced" as const },
    { title: "Create the app", caption: "Create or register an app", activeTime: "~5 min", detail: create[0]?.s ?? `Look for a "create app" or "register application" option in ${display}'s developer console. No matching sentence was found on the pages read.`, who: "you", waitAfter: "Instant", ...found(create[0]) },
    { title: "Add the redirect URI", caption: "Set redirect / callback URL", activeTime: "~2 min", detail: redirect[0]?.s ?? "Register the exact redirect URI your integration uses. No matching sentence was found on the pages read.", who: "you", waitAfter: "Instant", ...found(redirect[0]) },
    { title: "Choose scopes", caption: "Pick the narrowest scopes", activeTime: "~5 min", detail: scopes[0]?.s ?? "Request only the permissions you need. No matching sentence was found on the pages read.", who: "you", waitAfter: "Instant", ...found(scopes[0]) },
    ...(review.length ? [{ title: "Submit for review", caption: "Review step mentioned", activeTime: "~30 min", detail: review[0].s, who: "you", waitAfter: timed[0] ? wait : "Not published", ...found(review[0]) }] : []),
  ];

  const claim = (h: { s: string; p: Page }) => ({ text: h.s, evidence: "sourced" as const, source: h.p.url });
  const raw = {
    app: display, website: new URL(first.url).host.replace(/^(www|developers?|docs)\./, ""), category: "Quick scan",
    summary: `A quick scan of ${readPages.length} page(s) from ${display}'s own documentation. Sentences were extracted by keyword, not written by a model.`,
    headline: heavy ? "Self-serve to register, but the docs point to a long review. Plan for a wait." : review.length ? "Self-serve to register. The docs mention a review step: check if it applies to you." : "Self-serve to register. No review step found in the docs read.",
    quick: { setup: "~15-30 min", wait: wait.slice(0, 14), review: reviewTag }, difficulty,
    difficultyWhy: heavy ? "The pages mention a security assessment, invite-only access or a wait of weeks." : review.length ? "Registration is self-serve, and the docs mention a review or verification step." : "Provisional: no review step was found, but a quick scan cannot rule one out, so it is not rated Easy.",
    timeEstimate: { setup: "15-30 min (estimate, typical for self-serve OAuth registration)", approval: timed[0] ? wait : "Not published", approvalEvidence: timed[0] ? "sourced" : "unverified" },
    needsApproval: reviewTag === "Required" || reviewTag === "Optional", steps,
    requirements: [...create.slice(0, 1), ...redirect.slice(0, 1), ...scopes.slice(0, 1), ...review.slice(0, 2)].map(claim),
    blockers: review.slice(0, 2).map((r) => ({ title: "Review or verification", detail: r.s, whatToDo: "Read that page fully before you submit.", evidence: "sourced" as const, source: r.p.url })),
    agentCan: ["Open the provider's docs and developer console", "Fill in the app form with the redirect URI and scopes from this guide once you are signed in", "Keep the client ID and secret in your secret store"],
    youMust: ["Sign in to the provider", "Create the app, accept the terms and submit any review yourself"],
    ifBlocked: `Re-read the cited ${display} page for the exact rule you hit. If you are still stuck, ask ${display}'s developer support or forum, quoting your app's client ID (never the secret) and the exact error.`,
    uncertain: [
      "A quick scan: sentences were picked by keyword with no AI model, so it can miss or misread rules.",
      ...(review.length ? [] : ["No review or verification step was found. That is not proof there is none."]),
      ...(timed[0] ? [] : ["No approval time was found on the pages read."]),
      "Setup time is an estimate for a typical self-serve registration. Nothing was tested on a real account.",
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
