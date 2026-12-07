import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import crypto from "node:crypto";
import { put, list } from "@vercel/blob";
import type { GuideT } from "./schema";
import { appMethod, stepMethod, type Capability, type Method } from "./methods";

// A setup session: one agent (over MCP or the API) setting up one app's OAuth app, with a person stepping in at
// "your turn" steps. Stored as add-only events (one file each), so every server instance reads fresh state.
// No secret is ever stored: only the Composio auth config ID and the last 4 characters of the client ID.

export type Status = "todo" | "working" | "needs_you" | "done" | "failed";
export type PlanStep = { n: number; title: string; method: Method; url?: string; detail: string };
type Start = { type: "start"; at: string; slug: string; app: string; agent: string; via: "mcp" | "api" | "demo"; caps: Capability[]; plan: PlanStep[] };
type StepEv = { type: "step"; at: string; n: number; status: Status; by: "agent" | "human"; note?: string };
type KeysEv = { type: "keys"; at: string; authConfigId: string; clientIdEnd: string; demo: boolean };
type Ev = Start | StepEv | KeysEv;

const blobOn = () => process.env.OG_BLOB === "1" && !!process.env.BLOB_READ_WRITE_TOKEN;
const DIR = process.env.VERCEL ? path.join(os.tmpdir(), "sessions") : path.join(process.cwd(), ".data", "sessions");
const safeId = (id: string) => /^[a-z0-9]{10}$/.test(id);

async function append(id: string, ev: Ev) {
  const name = `${Date.now().toString().padStart(14, "0")}-${crypto.randomBytes(3).toString("hex")}.json`;
  if (blobOn()) {
    await put(`sessions/${id}/${name}`, JSON.stringify(ev), { access: "public", addRandomSuffix: false, contentType: "application/json" });
    return;
  }
  fs.mkdirSync(path.join(DIR, id), { recursive: true });
  fs.writeFileSync(path.join(DIR, id, name), JSON.stringify(ev));
}

async function events(id: string): Promise<Ev[]> {
  if (!safeId(id)) return [];
  if (blobOn()) {
    const { blobs } = await list({ prefix: `sessions/${id}/`, limit: 1000 });
    const sorted = blobs.sort((a, b) => a.pathname.localeCompare(b.pathname));
    // Each event has its own never-overwritten URL, so a cached copy is never stale.
    return (await Promise.all(sorted.map((b) => fetch(b.url).then((r) => r.json()).catch(() => null)))).filter(Boolean);
  }
  const d = path.join(DIR, id);
  if (!fs.existsSync(d)) return [];
  return fs.readdirSync(d).sort().map((f) => JSON.parse(fs.readFileSync(path.join(d, f), "utf8")));
}

export type Session = {
  id: string; slug: string; app: string; agent: string; via: Start["via"]; caps: Capability[]; startedAt: string;
  steps: (PlanStep & { status: Status; by?: "agent" | "human"; note?: string; at?: string })[];
  keys?: { authConfigId: string; clientIdEnd: string; demo: boolean };
  next?: number; waitingForYou: boolean; complete: boolean;
};

/** Plan for this agent: each guide step gets the method the agent can use, or goes to a person. */
export function makePlan(g: GuideT, caps: Capability[]): PlanStep[] {
  const m = appMethod(g.slug);
  const shortcut = (m.method === "api" && caps.includes("api")) || (m.method === "cli" && caps.includes("shell"));
  let steps: PlanStep[];
  if (shortcut) {
    // One API or CLI call replaces the console clicks. Keep only what comes after creation (distribution, review, install).
    const after = g.steps.filter((s) => /review|approv|distribut|publish|verif|submit|install|consent|marketplace/i.test(`${s.caption ?? ""} ${s.title}`));
    const first = m.flow ?? [
      ...(m.humanOnce ? [{ n: 0, title: m.humanOnce.replace(/\.$/, ""), method: "human" as Method, detail: m.humanOnce }] : []),
      { n: 0, title: `Create the ${g.app.replace(/ \(.*\)/, "")} app`, method: m.method, detail: m.how },
    ];
    steps = [
      ...first.map((x) => ({ n: 0, ...x })),
      ...after.map((s) => ({ n: 0, title: s.caption || s.title, method: stepMethod(s, m, caps), url: s.url, detail: s.detail })),
    ].map((x, i) => ({ ...x, n: i + 1 }));
  } else {
    steps = g.steps.map((s, i) => ({ n: i + 1, title: s.caption || s.title, method: stepMethod(s, m, caps), url: s.url, detail: s.detail }));
  }
  steps.push(shortcut
    ? { n: steps.length + 1, title: "Save the keys to Composio", method: "api", detail: "The agent got the keys from the provider's API. It sends them straight to Composio with save_keys (or the keys endpoint); only the auth config ID (ac_...) comes back." }
    : { n: steps.length + 1, title: "Save the keys to Composio", method: "human", detail: "Paste the client ID and secret on the session page (or the agent sends them to the keys endpoint). They go straight to Composio; only the auth config ID (ac_...) comes back." });
  steps.push({ n: steps.length + 1, title: "Connect a user", method: caps.includes("api") ? "api" : "human", detail: "Use the auth config ID to create a connect link. The user opens it, sees the consent screen and clicks Allow." });
  return steps;
}

export async function startSession(g: GuideT, o: { agent: string; via: Start["via"]; caps: Capability[] }) {
  const id = crypto.randomBytes(5).toString("hex");
  await append(id, { type: "start", at: new Date().toISOString(), slug: g.slug, app: g.app.replace(/ \(.*\)/, ""), agent: o.agent.slice(0, 60) || "Your agent", via: o.via, caps: o.caps, plan: makePlan(g, o.caps) });
  return (await getSession(id))!;
}

export async function getSession(id: string): Promise<Session | undefined> {
  const evs = await events(id);
  const s = evs.find((e): e is Start => e.type === "start");
  if (!s) return undefined;
  const steps: Session["steps"] = s.plan.map((p) => ({ ...p, status: "todo" as Status }));
  let keys: Session["keys"];
  for (const e of evs) {
    if (e.type === "step" && steps[e.n - 1]) Object.assign(steps[e.n - 1], { status: e.status, by: e.by, note: e.note, at: e.at });
    if (e.type === "keys") { keys = { authConfigId: e.authConfigId, clientIdEnd: e.clientIdEnd, demo: e.demo }; const k = steps[steps.length - 2]; Object.assign(k, { status: "done", by: "human", at: e.at }); }
  }
  const next = steps.find((x) => x.status !== "done")?.n;
  return {
    id, slug: s.slug, app: s.app, agent: s.agent, via: s.via, caps: s.caps, startedAt: s.at, steps, keys, next,
    waitingForYou: steps.some((x) => x.status === "needs_you"), complete: steps.every((x) => x.status === "done"),
  };
}

export async function reportStep(id: string, n: number, status: Status, by: "agent" | "human", note?: string) {
  const s = await getSession(id);
  if (!s) throw new Error("No session with that ID.");
  if (!s.steps[n - 1]) throw new Error(`Step out of range (1-${s.steps.length}).`);
  await append(id, { type: "step", at: new Date().toISOString(), n, status, by, note: note?.slice(0, 300) });
  return (await getSession(id))!;
}

// Composio toolkit slugs differ from ours for a few apps.
const TOOLKIT: Record<string, string> = { "google-drive": "googledrive", "google-calendar": "googlecalendar", "google-sheets": "googlesheets", "google-contacts": "googlecontacts", microsoft: "outlook", x: "twitter" };

/**
 * Send the keys straight to Composio and keep only the auth config ID. With no Composio API key this is a labelled
 * demo. The request body follows Composio's SDK field names; the REST body for your own OAuth app is not fully
 * documented, and this call has not been run against a real Composio account yet.
 */
export async function saveKeys(id: string, k: { clientId: string; clientSecret: string; scopes?: string[]; composioKey?: string }) {
  const s = await getSession(id);
  if (!s) throw new Error("No session with that ID.");
  if (!k.clientId?.trim() || !k.clientSecret?.trim()) throw new Error("Client ID and client secret are both needed.");
  let authConfigId: string, demo = false;
  if (k.composioKey) {
    const r = await fetch("https://backend.composio.dev/api/v3.1/auth_configs", {
      method: "POST",
      headers: { "x-api-key": k.composioKey, "content-type": "application/json" },
      body: JSON.stringify({ toolkit: { slug: TOOLKIT[s.slug] ?? s.slug }, auth_config: { type: "use_custom_auth", authScheme: "OAUTH2", credentials: { client_id: k.clientId.trim(), client_secret: k.clientSecret.trim(), ...(k.scopes?.length ? { scopes: k.scopes } : {}) } } }),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || !j?.auth_config?.id) throw new Error(`Composio did not accept the keys (${r.status}): ${JSON.stringify(j).slice(0, 200)}`);
    authConfigId = j.auth_config.id;
  } else {
    demo = true;
    const abc = "abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    authConfigId = `ac_${Array.from(crypto.randomBytes(12), (b) => abc[b % abc.length]).join("")}`;
  }
  await append(id, { type: "keys", at: new Date().toISOString(), authConfigId, clientIdEnd: k.clientId.trim().slice(-4), demo });
  return (await getSession(id))!;
}

/** What an agent gets back: state, links, and exactly what to do next. */
export function forAgent(s: Session, origin: string) {
  const watch = `${origin}/session/${s.id}`;
  const nx = s.next ? s.steps[s.next - 1] : undefined;
  const todo = !nx
    ? "All steps are done. Use the auth config ID to create a connect link for each user."
    : nx.status === "needs_you"
      ? `Waiting for the user on step ${nx.n}. Send them ${watch} and check this session again; continue when the step is done.`
      : nx.method === "human"
        ? `Step ${nx.n} is for the user. Report it as needs_you, then send them ${watch}.`
        : `Do step ${nx.n} yourself (${nx.method}), then report it as done.`;
  return {
    session: s.id, app: s.app, agent: s.agent, watch, next: s.next ?? null, whatToDoNow: todo,
    rules: "Report every step. Stop at steps marked human. Never ask the user to paste the client secret into a chat: keys go to the keys endpoint or the session page.",
    steps: s.steps.map(({ n, title, method, status, url, detail, note }) => ({ n, title, method, status, url, detail, note })),
    keys: s.keys ? { authConfigId: s.keys.authConfigId, demo: s.keys.demo } : null,
    complete: s.complete,
  };
}
