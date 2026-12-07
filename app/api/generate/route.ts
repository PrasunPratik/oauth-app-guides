import { generateGuide, friendlyError } from "@/lib/generate";
import { extractGuide } from "@/lib/extractive";
import { findGuide, saveGenerated } from "@/lib/store";
import { templateGuide } from "@/lib/template";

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
        const existing = await findGuide(q);
        // A standard-setup template is a stand-in: asking again re-runs the research and replaces it.
        if (existing && existing.meta.model !== "template") { emit({ type: "done", slug: existing.slug, cached: true }); return; }
        const key = q.toLowerCase();
        const running = inflight.get(key);
        if (running) { emit({ type: "status", message: "Someone just asked for this app. Joining that run…" }); emit({ type: "done", slug: await running }); return; }
        if (busyIps.has(ip)) throw new Error("You already have a guide being generated. Wait for it to finish.");
        // Over the hourly research limit: skip research and give the standard-setup guide straight away.
        const overLimit = limited(ip);
        busyIps.add(ip);
        const job = (async () => {
          let guide;
          try {
            if (overLimit) throw new Error("Live research limit reached for this hour, so research was skipped.");
            guide = process.env.ANTHROPIC_API_KEY && !process.env.ANTHROPIC_API_KEY.includes("yourrealkey") ? await generateGuide(q, emit) : await extractGuide(q, emit);
          } catch (e) {
            const m = e instanceof Error ? e.message : "Research failed.";
            if (/^Enter an app name/.test(m)) throw e; // not an app name: say so
            emit({ type: "status", message: `Could not read the docs (${m.split(".")[0]}). Building the guide from the standard OAuth setup…` });
            guide = templateGuide(q, `${m.replace(/ Try .*$/, "")}`);
          }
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
