import { findGuide } from "@/lib/store";
import { guideMarkdown } from "@/lib/agentdoc";

export const dynamic = "force-dynamic";

// One guide. JSON by default; ?format=md gives the agent runbook (steps marked AGENT or HUMAN, ending with how to connect the agent).
export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const g = await findGuide(decodeURIComponent(slug));
  const cors = { "access-control-allow-origin": "*" };
  if (!g) return Response.json({ error: "not_found", hint: "GET /api/guides for the list, or POST /api/mcp get_guide to research a new app" }, { status: 404, headers: cors });
  const u = new URL(req.url);
  if (u.searchParams.get("format") === "md") return new Response(guideMarkdown(g, u.origin), { headers: { ...cors, "content-type": "text/markdown; charset=utf-8" } });
  return Response.json({ ...g, url: `${u.origin}/guide/${g.slug}`, runbook: `${u.origin}/api/guides/${g.slug}?format=md` }, { headers: cors });
}
