import { findGuide, libraryGuides, generatedGuides, getGuide } from "@/lib/store";
import { guideFor } from "@/lib/run";
import { guideMarkdown, connectInfo } from "@/lib/agentdoc";
import { startSession, getSession, reportStep, saveKeys, forAgent, type Status } from "@/lib/sessions";
import type { Capability } from "@/lib/methods";

export const dynamic = "force-dynamic";
export const maxDuration = 300;

// Stateless MCP server over Streamable HTTP (JSON responses, no sessions). Add it to Claude Code, Cursor, Claude
// Desktop or any MCP client with the URL <site>/api/mcp.
const INSTRUCTIONS = `OAuth Guides: step-by-step guides for creating a provider OAuth app (for example to let an AI agent act in Gmail, Slack or HubSpot) and getting it approved.
To set up an app for the user: call start_setup with the app and what you can do (api, browser, shell). Give the user the watch link.
Work through the plan in order and call report_step after each step. At a step whose method is "human", report it as needs_you, tell the user what to do (they finish it on the watch page), and call get_session until it is done.
The keys step goes through the watch page or save_keys. Never ask the user to paste a client secret into the chat.
For reading only, get_guide returns the full runbook (it researches the app live if no guide exists yet).`;

const app = { type: "string", description: "App name or website, e.g. hubspot, slack.com, Xero" };
const tools = [
  { name: "search_guides", description: "Find apps that already have a guide. Returns name, difficulty, setup time, approval wait and the guide URL.", inputSchema: { type: "object", properties: { query: { type: "string", description: "Part of an app name; empty lists all" } } } },
  { name: "get_guide", description: "Get the full OAuth app setup guide for an app as a runbook: difficulty, time, approval wait, requirements, ordered steps (each marked AGENT or HUMAN, with the page to open and whether it was tested), blockers and how to connect the agent at the end. If the app has no guide yet, it is researched live first (about a minute).", inputSchema: { type: "object", properties: { app }, required: ["app"] } },
  { name: "get_step", description: "Get one step of an app's guide (1-based), to work through the setup one step at a time.", inputSchema: { type: "object", properties: { app, step: { type: "number" } }, required: ["app", "step"] } },
  { name: "start_setup", description: "Start a setup session for an app. Returns a plan where each step says how you can do it (api, cli, browser) or that the user must (human), plus a watch link for the user.", inputSchema: { type: "object", properties: { app, agent: { type: "string", description: "Your name, shown to the user" }, capabilities: { type: "array", items: { type: "string", enum: ["api", "browser", "shell"] }, description: "What you can do: call web APIs, drive a browser, run commands" } }, required: ["app", "capabilities"] } },
  { name: "get_session", description: "Current state of a setup session: each step's status and what to do now. Call it while waiting for the user.", inputSchema: { type: "object", properties: { session: { type: "string" } }, required: ["session"] } },
  { name: "report_step", description: "Report a step: working, done, failed, or needs_you (hand it to the user, who finishes it on the watch page).", inputSchema: { type: "object", properties: { session: { type: "string" }, step: { type: "number" }, status: { type: "string", enum: ["working", "done", "failed", "needs_you"] }, note: { type: "string" } }, required: ["session", "step", "status"] } },
  { name: "save_keys", description: "Only when YOU received the client ID and secret from the provider's API (for example Slack apps.manifest.create). Sends them straight to Composio and returns only the auth config ID. Never ask the user for the secret: they use the watch page.", inputSchema: { type: "object", properties: { session: { type: "string" }, clientId: { type: "string" }, clientSecret: { type: "string" }, composioApiKey: { type: "string", description: "Optional. Without it the result is a labelled demo ID." } }, required: ["session", "clientId", "clientSecret"] } },
  { name: "connect_agent", description: "The final step: how to give the new OAuth app's credentials to Composio or your own code, the exact redirect URI, the environment variable names, and how to test the connection.", inputSchema: { type: "object", properties: { app }, required: ["app"] } },
];

const text = (v: unknown, isError = false) => ({ content: [{ type: "text", text: typeof v === "string" ? v : JSON.stringify(v, null, 2) }], isError });

async function call(name: string, a: Record<string, unknown>, origin: string, who: string) {
  if (name === "search_guides") {
    const q = String(a.query ?? "").toLowerCase().trim();
    const all = [...libraryGuides(), ...(await generatedGuides())].filter((g) => g.meta.model !== "template" && (!q || g.app.toLowerCase().includes(q)));
    if (!all.length) return text(`No guide matches "${q}". Call get_guide with the app name and it will be researched live.`);
    return text(all.slice(0, 50).map((g) => ({ app: g.app, difficulty: g.difficulty, setup: g.quick.setup, approvalWait: g.quick.wait, review: g.quick.review, url: `${origin}/guide/${g.slug}` })));
  }
  try {
    if (name === "get_session") { const s = await getSession(String(a.session ?? "")); return s ? text(forAgent(s, origin)) : text("No session with that ID.", true); }
    if (name === "report_step") return text(forAgent(await reportStep(String(a.session ?? ""), Number(a.step), String(a.status) as Status, "agent", a.note ? String(a.note) : undefined), origin));
    if (name === "save_keys") return text(forAgent(await saveKeys(String(a.session ?? ""), { clientId: String(a.clientId ?? ""), clientSecret: String(a.clientSecret ?? ""), composioKey: a.composioApiKey ? String(a.composioApiKey) : undefined }), origin));
  } catch (e) { return text(e instanceof Error ? e.message : "Failed.", true); }
  const q = String(a.app ?? "").trim().slice(0, 200);
  if (!q) return text("Give an app name or website.", true);
  if (name === "get_guide") {
    try {
      const r = await guideFor(q, `mcp:${who}`, () => {});
      const g = await getGuide(r.slug);
      return g ? text(guideMarkdown(g, origin)) : text("The guide was made but could not be read back. Try again.", true);
    } catch (e) { return text(e instanceof Error ? e.message : "Could not make a guide.", true); }
  }
  const g = await findGuide(q);
  if (!g) return text(`No guide for "${q}" yet. Call get_guide first; it researches the app live.`, true);
  if (name === "start_setup") {
    const caps = (Array.isArray(a.capabilities) ? a.capabilities : []).map(String).filter((c): c is Capability => ["api", "browser", "shell"].includes(c));
    return text(forAgent(await startSession(g, { agent: String(a.agent || "Your agent"), via: "mcp", caps }), origin));
  }
  if (name === "get_step") {
    const n = Number(a.step);
    if (n === g.steps.length + 1) return text({ app: g.app, step: n, of: n, who: "either", ...connectInfo(g) });
    const s = g.steps[n - 1];
    return s ? text({ app: g.app, step: n, of: g.steps.length + 1, ...s, who: s.who === "you" ? "human" : s.who }) : text(`Step out of range (1-${g.steps.length + 1}).`, true);
  }
  if (name === "connect_agent") return text(connectInfo(g));
  return text(`Unknown tool: ${name}. Call tools/list.`, true);
}

const VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];

export async function POST(req: Request) {
  let m: { id?: number | string; method?: string; params?: { name?: string; arguments?: Record<string, unknown>; protocolVersion?: string } };
  try { m = await req.json(); } catch { return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 }); }
  if (!m || typeof m !== "object" || Array.isArray(m)) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } }, { status: 400 });
  if (m.id === undefined) return new Response(null, { status: 202 }); // notification
  const ok = (result: unknown) => Response.json({ jsonrpc: "2.0", id: m.id, result });
  const origin = new URL(req.url).origin;
  const who = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  switch (m.method) {
    case "initialize": {
      const v = m.params?.protocolVersion;
      return ok({ protocolVersion: v && VERSIONS.includes(v) ? v : VERSIONS[1], capabilities: { tools: {} }, serverInfo: { name: "oauth-guides", version: "1.0.0" }, instructions: INSTRUCTIONS });
    }
    case "ping": return ok({});
    case "tools/list": return ok({ tools });
    case "tools/call": return ok(await call(m.params?.name ?? "", m.params?.arguments ?? {}, origin, who));
    default: return Response.json({ jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "Method not found" } });
  }
}

// No server-to-client stream: this server only answers requests.
export function GET() { return new Response("This MCP server answers POST requests only.", { status: 405, headers: { allow: "POST" } }); }
