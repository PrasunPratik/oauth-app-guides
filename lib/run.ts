import { generateGuide } from "./generate";
import { extractGuide } from "./extractive";
import { findGuide, saveGenerated } from "./store";
import { templateGuide } from "./template";
import type { GuideT } from "./schema";

type Emit = (e: { type: string; [k: string]: unknown }) => void;

// Shared by the website (/api/generate) and AI tools (/api/mcp), so both get the same guide for the same app.
// Prototype-grade guard so a public link cannot burn the API key: per-caller hourly cap, one run per caller at a
// time, and identical in-flight queries share one run. (In-memory: per server instance.)
const hits = new Map<string, number[]>();
const busy = new Set<string>();
const inflight = new Map<string, Promise<string>>();
const PER_HOUR = Number(process.env.GENERATE_PER_HOUR || 6);

function limited(who: string) {
  const now = Date.now();
  const recent = (hits.get(who) || []).filter((t) => now - t < 3_600_000);
  hits.set(who, recent);
  if (recent.length >= PER_HOUR) return true;
  recent.push(now);
  return false;
}

/** Return the slug of a guide for `q`: an existing one, or one researched live now. Never leaves the caller empty-handed:
 * if research fails, a labelled standard-setup guide (all steps Unverified) is saved instead. */
export async function guideFor(q: string, who: string, emit: Emit): Promise<{ slug: string; cached: boolean }> {
  const existing = await findGuide(q);
  // A standard-setup template is a stand-in: asking again re-runs the research and replaces it.
  if (existing && existing.meta.model !== "template") return { slug: existing.slug, cached: true };
  const key = q.toLowerCase();
  const running = inflight.get(key);
  if (running) { emit({ type: "status", message: "Someone just asked for this app. Joining that run…" }); return { slug: await running, cached: false }; }
  if (busy.has(who)) throw new Error("You already have a guide being generated. Wait for it to finish.");
  const overLimit = limited(who);
  busy.add(who);
  const job = (async () => {
    let guide: GuideT;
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
  try { return { slug: await job, cached: false }; } finally { inflight.delete(key); busy.delete(who); }
}
