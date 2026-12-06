import { generateGuide } from "@/lib/generate";
import { findGuide, saveGenerated } from "@/lib/store";

export const maxDuration = 300;

export async function POST(req: Request) {
  if (Number(req.headers.get("content-length") || 0) > 2048) return new Response("Request too large", { status: 413 });
  const { query } = (await req.json().catch(() => ({}))) as { query?: string };
  const q = (query || "").trim().slice(0, 200);
  const enc = new TextEncoder();

  const body = new ReadableStream({
    async start(controller) {
      const emit = (e: object) => controller.enqueue(enc.encode(JSON.stringify(e) + "\n"));
      try {
        if (!q) throw new Error("Enter an app name or website.");
        const existing = await findGuide(q);
        if (existing) {
          emit({ type: "done", slug: existing.slug, cached: true });
        } else {
          if (!process.env.ANTHROPIC_API_KEY) {
            console.error("ANTHROPIC_API_KEY is not set");
            throw new Error("Live guide generation is unavailable right now. Pick one of the ready guides below.");
          }
          const guide = await generateGuide(q, emit);
          await saveGenerated(guide);
          emit({ type: "done", slug: guide.slug });
        }
      } catch (e) {
        emit({ type: "error", message: e instanceof Error ? e.message : "Generation failed" });
      } finally {
        controller.close();
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
