import { getSession, forAgent } from "@/lib/sessions";

export const dynamic = "force-dynamic";
const cors = { "access-control-allow-origin": "*" };

// Session state. Agents poll this while the user does a "your turn" step.
export async function GET(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const s = await getSession((await ctx.params).id);
  if (!s) return Response.json({ error: "not_found" }, { status: 404, headers: cors });
  const u = new URL(req.url);
  return Response.json(u.searchParams.get("view") === "page" ? s : forAgent(s, u.origin), { headers: { ...cors, "cache-control": "no-store" } });
}
