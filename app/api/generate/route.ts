import { generateGuide, friendlyError } from "@/lib/generate";
import { findGuide, saveGenerated } from "@/lib/store";

export const maxDuration = 300;

// Prototype-grade guard so a public link cannot burn the API key: per-IP hourly cap, one run per IP at a time,
// and identical in-flight queries share one run. (In-memory: per server instance.)
const hits = new Map<string, number[]>();
const busyIps = new Set<string>();
const inflight = new Map<string, Promise<string>>();
const PER_HOUR = Number(process.env.GENERATE_PER_HOUR || 6);

function limited(ip: string) {
  const now = Date.now();
  const recent = (hits.get(ip) || []).filter((t) => now - t < 3_600_000);
  hits.set(ip, recent);
  if (recent.length >= PER_HOUR) return true;
  recent.push(now);
  return false;
}

export async function POST(req: Request) {
  const json = (message: string, status: number) => Response.json({ type: "error", message }, { status });
  if (Number(req.headers.get("content-length") || 0) > 2048) return json("Request too large.", 413);
  const { query } = (await req.json().catch(() => ({}))) as { query?: string };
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
        const existing = await findGuide(q);
        if (existing) { emit({ type: "done", slug: existing.slug, cached: true }); return; }
        if (!process.env.ANTHROPIC_API_KEY) {
          console.error("ANTHROPIC_API_KEY is not set");
          throw new Error("Live guide generation is unavailable right now. Pick one of the ready guides below.");
        }
        const key = q.toLowerCase();
        const running = inflight.get(key);
        if (running) { emit({ type: "status", message: "Someone just asked for this app. Joining that run…" }); emit({ type: "done", slug: await running }); return; }
        if (busyIps.has(ip)) throw new Error("You already have a guide being generated. Wait for it to finish.");
        if (limited(ip)) throw new Error("You have reached the hourly limit for live generation. Pick one of the ready guides.");
        busyIps.add(ip);
        const job = (async () => {
          const guide = await generateGuide(q, emit);
          await saveGenerated(guide);
          return guide.slug;
        })();
        inflight.set(key, job);
        try { emit({ type: "done", slug: await job }); } finally { inflight.delete(key); busyIps.delete(ip); }
      } catch (e) {
        const m = e instanceof Error ? e.message : friendlyError(e);
        emit({ type: "error", message: m });
      } finally {
        try { controller.close(); } catch {}
      }
    },
  });
  return new Response(body, { headers: { "Content-Type": "application/x-ndjson", "Cache-Control": "no-store" } });
}
