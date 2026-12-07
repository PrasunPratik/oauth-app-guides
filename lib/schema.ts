import { z } from "zod";

export const Evidence = z.enum(["tested", "sourced", "unverified"]);
export type EvidenceT = z.infer<typeof Evidence>;

const Claim = z.object({
  text: z.string(),
  evidence: Evidence,
  source: z.string().optional(), // URL
});

export const Guide = z.object({
  slug: z.string(),
  app: z.string(),
  website: z.string(),
  logo: z.string().optional(), // /logos/x.svg or a favicon URL
  category: z.string(),
  summary: z.string(),
  headline: z.string(), // one line verdict, <= 80 chars
  quick: z.object({ setup: z.string(), wait: z.string(), review: z.enum(["None", "Optional", "Required", "Unknown"]), now: z.string().optional(), approval: z.string().optional(), source: z.string().optional() }),
  difficulty: z.enum(["easy", "medium", "hard"]),
  difficultyWhy: z.string(),
  timeEstimate: z.object({
    setup: z.string(), // e.g. "10-15 minutes"
    approval: z.string(), // e.g. "None" | "3-10 business days"
    approvalEvidence: Evidence,
  }),
  needsApproval: z.boolean(),
  steps: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      who: z.enum(["agent", "you", "either"]),
      source: z.string().optional(),
      url: z.string().optional(), // exact page to open
      caption: z.string().optional(), // <= 7 words, shown under the screenshot
      activeTime: z.string().optional(), // e.g. "2 min"
      waitAfter: z.string().optional(), // e.g. "Instant" | "2-3 days"
      image: z.string().optional(), // /steps/<slug>/<n>.png (real screenshot)
      hotspot: z.object({ x: z.number(), y: z.number(), w: z.number(), h: z.number() }).optional(), // % of image
      agentTime: z.string().optional(), // MEASURED agent click-through time, e.g. "0.6 s"
      hotspotLabel: z.string().optional(),
      verified: Evidence.optional(),
    }),
  ),
  requirements: z.array(Claim),
  blockers: z.array(
    z.object({
      title: z.string(),
      detail: z.string(),
      whatToDo: z.string(),
      evidence: Evidence,
      source: z.string().optional(),
      step: z.number().optional(), // 1-based step it belongs to; steps.length + 2 = "Connect and test"
    }),
  ),
  variants: z
    .array(
      z.object({
        name: z.string(),
        slug: z.string().optional(),
        tier: z.enum(["open", "sensitive", "restricted", "unknown"]),
        scopes: z.string(),
        note: z.string(),
        evidence: Evidence,
        source: z.string().optional(),
      }),
    )
    .optional(),
  composio: z.object({ status: z.enum(["managed", "own", "both"]), source: z.string() }).optional(),
  agentCan: z.array(z.string()),
  youMust: z.array(z.string()),
  ifBlocked: z.string(),
  uncertain: z.array(z.string()),
  sources: z.array(z.object({ title: z.string(), url: z.string() })),
  meta: z.object({
    origin: z.enum(["library", "generated"]),
    generatedAt: z.string(),
    model: z.string().optional(),
    tested: z.boolean(),
    verifiedAt: z.string().optional(),
    testNote: z.string().optional(), // what was actually run, and when
    trace: z
      .object({
        searches: z.array(z.string()),
        read: z.array(z.object({ title: z.string(), url: z.string() })),
        downgraded: z.number(),
        fetchedPages: z.number(),
        searchOnly: z.boolean().optional(),
      })
      .optional(), // what the research agent actually did (generated guides)
  }),
});
export type GuideT = z.infer<typeof Guide>;

export const slugify = (s: string) =>
  s.toLowerCase().replace(/https?:\/\/(www\.)?/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 60);
