import { assist } from "@/lib/assistant";

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") || 0) > 2048) return Response.json({ reply: "That request is too long." }, { status: 413 });
  const { prompt } = ((await req.json().catch(() => null)) ?? {}) as { prompt?: string };
  return Response.json(await assist(String(prompt || "")));
}
