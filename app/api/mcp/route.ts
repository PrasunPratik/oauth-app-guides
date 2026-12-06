import { findGuide, libraryGuides, generatedGuides } from "@/lib/store";

export const dynamic = "force-dynamic";

// Minimal stateless MCP server (Streamable HTTP, JSON responses only).
const tools = [
  { name: "list_guides", description: "List all apps that have an OAuth app-creation guide.", inputSchema: { type: "object", properties: {} } },
  { name: "lookup_guide", description: "Get the full guide for an app: difficulty, setup time, approval wait, blockers, and ordered steps. Each step says who does it (agent or human), its URL, and whether it was tested, sourced or unverified.", inputSchema: { type: "object", properties: { app: { type: "string", description: "App name or domain, e.g. github, slack.com" } }, required: ["app"] } },
  { name: "get_step", description: "Get one step of an app's guide (1-based).", inputSchema: { type: "object", properties: { app: { type: "string" }, step: { type: "number" } }, required: ["app", "step"] } },
];

const text = (v: unknown, isError = false) => ({ content: [{ type: "text", text: typeof v === "string" ? v : JSON.stringify(v, null, 2) }], isError });

async function call(name: string, a: Record<string, unknown>) {
  if (name === "list_guides") return text([...libraryGuides(), ...(await generatedGuides())].map((g) => ({ slug: g.slug, app: g.app, difficulty: g.difficulty, headline: g.headline })));
  if (name !== "lookup_guide" && name !== "get_step") return text(`Unknown tool: ${name}. Call tools/list.`, true);
  const g = await findGuide(String(a.app ?? ""));
  if (!g) return text("No guide for that app. Call list_guides.", true);
  if (name === "lookup_guide") return text(g);
  if (name === "get_step") {
    const s = g.steps[Number(a.step) - 1];
    return s ? text({ app: g.app, step: Number(a.step), of: g.steps.length, ...s }) : text(`Step out of range (1-${g.steps.length}).`, true);
  }
  return text("Unknown tool.", true);
}

export async function POST(req: Request) {
  let m: { id?: number | string; method?: string; params?: { name?: string; arguments?: Record<string, unknown> } };
  try { m = await req.json(); } catch { return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } }, { status: 400 }); }
  if (!m || typeof m !== "object" || Array.isArray(m)) return Response.json({ jsonrpc: "2.0", id: null, error: { code: -32600, message: "Invalid Request" } }, { status: 400 });
  if (m.id === undefined) return new Response(null, { status: 202 });
  const ok = (result: unknown) => Response.json({ jsonrpc: "2.0", id: m.id, result });
  switch (m.method) {
    case "initialize": return ok({ protocolVersion: "2025-03-26", capabilities: { tools: {} }, serverInfo: { name: "oauth-guides", version: "0.1.0" } });
    case "ping": return ok({});
    case "tools/list": return ok({ tools });
    case "tools/call": return ok(await call(m.params?.name ?? "", m.params?.arguments ?? {}));
    default: return Response.json({ jsonrpc: "2.0", id: m.id, error: { code: -32601, message: "Method not found" } });
  }
}
