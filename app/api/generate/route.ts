import { friendlyError } from "@/lib/generate";
import { guideFor } from "@/lib/run";

export const maxDuration = 300;

export async function POST(req: Request) {
  const json = (message: string, status: number) => Response.json({ type: "error", message }, { status });
  if (Number(req.headers.get("content-length") || 0) > 2048) return json("Request too large.", 413);
  const { query } = ((await req.json().catch(() => null)) ?? {}) as { query?: string };
  const q = (query || "").trim().slice(0, 200);
  if (!q) return json("Enter an app name or website.", 400);
  const ip = (req.headers.get("x-forwarded-for") || "local").split(",")[0].trim();
  const enc = new TextEncoder();

  const body = new ReadableStream({
    async start(controller) {
      let open = true;
      // A closed client must not abort the run: keep generating and saving.
      const emit = (e: object) => { if (!open) return; try { controller.enqueue(enc.encode(JSON.stringify(e) + "\n")); } catch { open = false; } };
      try {
        const r = await guideFor(q, ip, emit);
        emit({ type: "done", slug: r.slug, ...(r.cached ? { cached: true } : {}) });
      } catch (e) {
        emit({ type: "error", message: e instanceof Error ? e.message : friendlyError(e) });
      } finally {
        try { controller.close(); } catch {}
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
