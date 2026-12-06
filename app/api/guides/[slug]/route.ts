import { findGuide } from "@/lib/store";

export const dynamic = "force-dynamic";

export async function GET(req: Request, ctx: { params: Promise<{ slug: string }> }) {
  const { slug } = await ctx.params;
  const g = await findGuide(decodeURIComponent(slug));
  const cors = { "access-control-allow-origin": "*" };
  if (!g) return Response.json({ error: "not_found", hint: "GET /api/guides for the list" }, { status: 404, headers: cors });
  const origin = new URL(req.url).origin;
  return Response.json({ ...g, url: `${origin}/guide/${g.slug}` }, { headers: cors });
}
