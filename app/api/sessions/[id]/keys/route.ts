import { saveKeys, forAgent } from "@/lib/sessions";

export const dynamic = "force-dynamic";
const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-composio-api-key" };
export const OPTIONS = () => new Response(null, { headers: { ...cors, "access-control-allow-methods": "POST" } });

// Keys go straight to Composio; only the auth config ID comes back. Nothing secret is stored or echoed.
// Body: {"clientId":"...","clientSecret":"...","scopes":["..."]}. Header x-composio-api-key, or none for a labelled demo.
export async function POST(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const b = await req.json().catch(() => ({}));
  try {
    const s = await saveKeys((await ctx.params).id, { clientId: String(b.clientId ?? ""), clientSecret: String(b.clientSecret ?? ""), scopes: Array.isArray(b.scopes) ? b.scopes.map(String) : undefined, composioKey: req.headers.get("x-composio-api-key") || undefined });
    return Response.json(forAgent(s, new URL(req.url).origin), { headers: cors });
  } catch (e) { return Response.json({ error: e instanceof Error ? e.message : "failed" }, { status: 400, headers: cors }); }
}
