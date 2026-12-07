import { findGuide } from "@/lib/store";
import { startSession, forAgent } from "@/lib/sessions";
import type { Capability } from "@/lib/methods";

export const dynamic = "force-dynamic";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-composio-api-key" };
export const OPTIONS = () => new Response(null, { headers: { ...cors, "access-control-allow-methods": "GET, POST" } });

// Start a setup session: {"app":"slack","agent":"My agent","capabilities":["api","browser","shell"]}
export async function POST(req: Request) {
  const b = await req.json().catch(() => ({}));
  const g = b?.app ? await findGuide(String(b.app)) : undefined;
  if (!g) return Response.json({ error: "no_guide", hint: "Give an app with a guide (GET /api/guides), or research it first with POST /api/generate." }, { status: 404, headers: cors });
  const caps = (Array.isArray(b.capabilities) ? b.capabilities : ["browser"]).filter((c: string): c is Capability => ["api", "browser", "shell"].includes(c));
  const via = b.via === "demo" ? "demo" : "api";
  const s = await startSession(g, { agent: String(b.agent || "Your agent"), via, caps });
  return Response.json(forAgent(s, new URL(req.url).origin), { status: 201, headers: cors });
}
