import { reportStep, forAgent, type Status } from "@/lib/sessions";

export const dynamic = "force-dynamic";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type" };
export const OPTIONS = () => new Response(null, { headers: { ...cors, "access-control-allow-methods": "POST" } });
const OK: Status[] = ["working", "needs_you", "done", "failed"];

// Report a step: {"status":"done"|"working"|"needs_you"|"failed","note":"...","by":"agent"|"human"}
export async function POST(req: Request, ctx: { params: Promise<{ id: string; n: string }> }) {
  const { id, n } = await ctx.params;
  const b = await req.json().catch(() => ({}));
  if (!OK.includes(b?.status)) return Response.json({ error: "bad_status", allowed: OK }, { status: 400, headers: cors });
  try {
    const s = await reportStep(id, Number(n), b.status, b.by === "human" ? "human" : "agent", b.note ? String(b.note) : undefined);
    return Response.json(forAgent(s, new URL(req.url).origin), { headers: cors });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "failed" }, { status: 400, headers: cors }); }
}
