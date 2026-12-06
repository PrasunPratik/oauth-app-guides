import { generatedGuides, libraryGuides } from "./store";
import type { GuideT } from "./schema";

// Keyless assistant: turns a plain-language request into an action inside this app (open, filter, compare, draft,
// generate). It runs no model and never touches provider accounts. Unknown requests get a short help message.

export type Link = { label: string; href: string };
export type AssistantResult = {
  reply: string;
  links?: Link[];
  copy?: { label: string; text: string }[];
  action?: { type: "navigate"; href: string } | { type: "generate"; query: string };
};

const short = (g: GuideT) => g.app.replace(/\s*\(.*\)/, "");
const word = (t: string, w: string) => new RegExp(`(^|[^a-z0-9])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i").test(t);
const REDIRECT = "https://backend.composio.dev/api/v3/toolkits/auth/callback";

export async function assist(promptRaw: string): Promise<AssistantResult> {
  const text = promptRaw.trim().slice(0, 300);
  const t = text.toLowerCase();
  if (!t) return { reply: "Tell me what you want done, for example “compare Slack and HubSpot” or “which apps need no review?”." };

  const all = [...libraryGuides(), ...(await generatedGuides())];
  const mentioned = all
    .map((g) => ({ g, at: Math.min(...[short(g).toLowerCase(), g.slug].map((n) => { const m = t.search(new RegExp(`(^|[^a-z0-9])${n.replace(/[^a-z0-9]/g, ".?")}([^a-z0-9]|$)`)); return m < 0 ? 1e9 : m; })) }))
    .filter((x) => x.at < 1e9)
    // "google" alone should not shadow a more specific "google drive"
    .filter((x, _, arr) => !arr.some((y) => y !== x && short(y.g).toLowerCase().startsWith(short(x.g).toLowerCase() + " ") && y.at <= x.at + 8))
    .sort((a, b) => a.at - b.at)
    .map((x) => x.g);
  const link = (g: GuideT, hash = ""): Link => ({ label: short(g), href: `/guide/${g.slug}${hash}` });
  const line = (g: GuideT) => `${short(g)}: ${g.difficulty}, setup ${g.quick.setup}, wait ${g.quick.wait}, review ${g.quick.review}`;

  // 1. compare
  if (mentioned.length >= 2 && /(compare|\bvs\b|versus|difference|which is (easier|harder))/.test(t)) {
    const pick = mentioned.slice(0, 4);
    return { reply: pick.map(line).join("\n"), links: pick.map((g) => link(g)) };
  }

  // 2. drafts and checklists for one app
  const one = mentioned[0];
  if (one && /(scope justification|justify|review form|demo video|video outline|draft|write)/.test(t)) {
    const n = short(one);
    return {
      reply: `Drafts for ${n}. Edit the bracketed parts before you use them.`,
      copy: [
        { label: "Scope justification", text: `<Your app> lets users connect their ${n} account so an AI agent can act for them. We request only the scopes we need, and only to: <one sentence per scope on what the user sees or gets>. We do not store data beyond what the feature needs, and users can disconnect at any time. Privacy policy: <URL>.` },
        { label: "Demo video outline", text: `1. Show your app and the user clicking Connect ${n}.\n2. Show the ${n} consent screen with your app name and every requested scope visible.\n3. Approve, and show where the data or action appears.\n4. For each scope, show the feature that uses it.\n5. Show how a user disconnects and revokes access.` },
      ],
      links: [link(one)],
    };
  }
  if (/(redirect uri|callback url|redirect url)/.test(t)) {
    return { reply: "This is the redirect URI to register if you connect through Composio. It must match exactly.", copy: [{ label: "Redirect URI", text: REDIRECT }], links: one ? [link(one)] : undefined };
  }
  if (one && /(checklist|steps|walk me|what do i do|how do i|how to)/.test(t) && !/step\s*\d/.test(t)) {
    const who = (w: string) => (w === "agent" ? "agent" : w === "you" ? "you" : "either");
    return { reply: one.steps.map((s, i) => `${i + 1}. ${s.caption || s.title} (${who(s.who)}${s.activeTime ? `, ${s.activeTime}` : ""})`).join("\n"), links: [link(one)] };
  }

  // 3. open a guide or a step
  const step = t.match(/step\s*(\d+)/);
  if (one && (step || /(open|show|go to|take me|navigate|view)/.test(t)) && !/(who|agent|time|long|review|approval|scope)/.test(t.replace(/step\s*\d+/, ""))) {
    const n = step ? Math.min(Math.max(+step[1], 1), one.steps.length) : 0;
    const href = `/guide/${one.slug}${n ? `#step-${n}` : ""}`;
    return { reply: n ? `Opening ${short(one)}, step ${n}.` : `Opening the ${short(one)} guide.`, action: { type: "navigate", href } };
  }

  // 4. questions about one app
  if (one) {
    if (/(agent|automat|who does|can you do)/.test(t)) return { reply: `An agent can: ${one.agentCan.join("; ")}.\nYou must: ${one.youMust.join("; ")}.`, links: [link(one)] };
    if (/(review|approv|verif|block|reject)/.test(t)) return { reply: `${short(one)} review: ${one.quick.review}. Wait: ${one.quick.wait}.\n${one.headline}${one.blockers[0] ? `\nWatch out: ${one.blockers[0].title}. ${one.blockers[0].whatToDo}` : ""}`, links: [link(one)] };
    if (/(how long|time|wait|setup|effort|hard|easy|difficult)/.test(t)) return { reply: `${line(one)}.\n${one.difficultyWhy}`, links: [link(one)] };
    if (/(composio|managed|own app|bring)/.test(t) && one.composio) return { reply: one.composio.status === "own" ? `Composio has no managed ${short(one)} app, so you register your own.` : `Composio offers a managed ${short(one)} app${one.composio.status === "both" ? " for some auth methods" : ""}. Register your own for branding, extra scopes or your own rate limits.`, links: [link(one)] };
    return { reply: `${line(one)}.\n${one.headline}`, links: [link(one)], action: /(open|show|go)/.test(t) ? { type: "navigate", href: `/guide/${one.slug}` } : undefined };
  }

  // 5. filter the library
  const lv = /(\beasy\b|simple|quick|no hassle)/.test(t) ? "easy" : /(\bhard\b|difficult|toughest|heavy)/.test(t) ? "hard" : /\bmedium\b/.test(t) ? "medium" : "";
  const noReview = /(no review|without review|no approval|skip review|no verification|don'?t need review)/.test(t);
  const needReview = !noReview && /(needs? (a )?review|requires? (a )?review|approval|verification|reviewed)/.test(t);
  const managed = /(managed|composio has|no setup needed|skip registering)/.test(t);
  const own = /(own app|bring (your )?own|no managed|must register)/.test(t);
  const tested = /(tested|verified in a (real )?browser|clicked)/.test(t);
  if (lv || noReview || needReview || managed || own || tested || /(list|which|what|show).*(apps|guides)|all apps/.test(t)) {
    const out = all.filter((g) =>
      (!lv || g.difficulty === lv) &&
      (!noReview || g.quick.review === "None") &&
      (!needReview || g.quick.review === "Required" || g.quick.review === "Optional") &&
      (!managed || g.composio?.status === "managed" || g.composio?.status === "both") &&
      (!own || g.composio?.status === "own") &&
      (!tested || g.steps.some((s) => s.verified === "tested")));
    if (out.length === 0) return { reply: "No guide matches all of that." };
    const label = [lv, noReview && "no review", needReview && "review needed", managed && "Composio managed", own && "bring your own", tested && "tested steps"].filter(Boolean).join(", ") || "all";
    return { reply: `${out.length} app${out.length > 1 ? "s" : ""} (${label}).`, links: out.slice(0, 14).map((g) => link(g)), action: lv && !noReview && !needReview && !managed && !own && !tested ? { type: "navigate", href: `/?level=${lv}` } : undefined };
  }

  // 6. generate a guide for an app we do not have
  const m = t.match(/(?:generate|research|scan|look ?up|find|guide|create|set ?up|setup|add)(?: a| an| the)?(?: oauth)?(?: guide| app| setup)?(?: for| on| about| of)?\s+([a-z0-9][a-z0-9 .\-/:]{1,60})$/i) || text.match(/^([A-Za-z0-9][A-Za-z0-9\-]*\.[A-Za-z0-9.\-/:]{2,60})$/);
  if (m) {
    const query = m[1].trim().replace(/\s+(please|now)$/i, "");
    if (query.split(/\s+/).length <= 3) return { reply: `I don't have a guide for “${query}”. Starting a live quick scan.`, action: { type: "generate", query } };
  }

  return { reply: "I can open a guide or step, compare apps, filter by difficulty, review or Composio status, draft a scope justification, or scan a new app. Try “compare Slack and HubSpot” or “scan Pipedrive”." };
}
