import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { put, list } from "@vercel/blob";
import { Guide, GuideT } from "./schema";

const LIB = path.join(process.cwd(), "data", "guides");
// Agent-generated guides that ship with the app (read-only).
const BUNDLED = path.join(process.cwd(), "data", "generated");
// Generated guides: writable dir. On serverless (read-only FS) fall back to tmp.
const GEN = process.env.GENERATED_DIR || (process.env.VERCEL ? path.join(os.tmpdir(), "guides") : path.join(process.cwd(), ".data", "generated"));

function readDir(dir: string): GuideT[] {
  if (!fs.existsSync(dir)) return [];
  return fs
    .readdirSync(dir)
    .filter((f) => f.endsWith(".json"))
    .flatMap((f) => {
      const parsed = Guide.safeParse(JSON.parse(fs.readFileSync(path.join(dir, f), "utf8")));
      return parsed.success ? [parsed.data] : [];
    });
}

// Vercel Blob is off unless OG_BLOB=1: the free store was suspended once, so the app no longer depends on it.
const blobOn = () => process.env.OG_BLOB === "1" && !!process.env.BLOB_READ_WRITE_TOKEN;

let lib: GuideT[] | null = null;
// Ready guides ship with the app and never change at runtime: read them once.
export const libraryGuides = () => (lib ??= readDir(LIB).sort((a, b) => a.app.localeCompare(b.app)));

// Generated guides are cached in memory per server instance: fetching ~100 blobs on every request made pages slow.
// The cache is served at once and refreshed in the background after a minute; a save updates it directly.
let cache: { at: number; guides: GuideT[] } | null = null;
let refreshing: Promise<GuideT[]> | null = null;
const TTL = 60_000;

async function loadGenerated(): Promise<GuideT[]> {
  if (!blobOn()) {
    const made = readDir(GEN);
    return [...readDir(BUNDLED).filter((b) => !made.some((m) => m.slug === b.slug)), ...made].sort((a, b) => a.app.localeCompare(b.app));
  }
  try {
    const { blobs } = await list({ prefix: "generated/", limit: 1000 });
    const out = await Promise.all(
      blobs.map(async (b) => {
        const r = await fetch(b.url, { cache: "no-store" });
        const parsed = Guide.safeParse(await r.json().catch(() => null));
        return parsed.success ? [parsed.data] : [];
      }),
    );
    return out.flat().sort((a, b) => a.app.localeCompare(b.app));
  } catch {
    return cache?.guides ?? [];
  }
}

function refresh() {
  refreshing ??= loadGenerated().then((g) => { cache = { at: Date.now(), guides: g }; return g; }).finally(() => { refreshing = null; });
  return refreshing;
}

/** Generated guides: the ones shipped in data/generated plus any made on this server (temporary on Vercel). */
export async function generatedGuides(): Promise<GuideT[]> {
  if (!cache) return refresh();
  if (Date.now() - cache.at > TTL) void refresh();
  return cache.guides;
}

export async function getGuide(slug: string) {
  const lib = libraryGuides().find((g) => g.slug === slug);
  if (lib) return lib;
  const hit = (await generatedGuides()).find((g) => g.slug === slug);
  if (hit) return hit;
  if (!blobOn()) {
    // Saved a moment ago by another server worker: read that one file.
    const f = path.join(GEN, `${slug.replace(/[^a-z0-9-]/g, "")}.json`);
    if (!fs.existsSync(f)) return undefined;
    const parsed = Guide.safeParse(JSON.parse(fs.readFileSync(f, "utf8")));
    return parsed.success ? parsed.data : undefined;
  }
  // Not in this instance's cache yet (made on another instance a moment ago): read that one blob.
  try {
    const { blobs } = await list({ prefix: `generated/${slug}.json`, limit: 1 });
    if (!blobs[0]) return undefined;
    const parsed = Guide.safeParse(await (await fetch(blobs[0].url, { cache: "no-store" })).json());
    return parsed.success ? parsed.data : undefined;
  } catch { return undefined; }
}

export async function saveGenerated(g: GuideT) {
  if (blobOn()) {
    await put(`generated/${g.slug}.json`, JSON.stringify(g), { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
    if (cache) cache.guides = [...cache.guides.filter((x) => x.slug !== g.slug), g];
    return;
  }
  fs.mkdirSync(GEN, { recursive: true });
  fs.writeFileSync(path.join(GEN, `${g.slug}.json`), JSON.stringify(g, null, 2));
}

const norm = (v: string) =>
  v.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0].replace(/\.[a-z]{2,6}$/, "").replace(/[^a-z0-9]/g, "");
export const ALIASES: Record<string, string> = {
  azure: "microsoft", azuread: "microsoft", azureactivedirectory: "microsoft", entra: "microsoft", entraid: "microsoft", microsoftentra: "microsoft",
  microsoftgraph: "microsoft", graph: "microsoft", outlook: "microsoft", office365: "microsoft", microsoft365: "microsoft", m365: "microsoft",
  teams: "microsoft", microsoftteams: "microsoft", onedrive: "microsoft", sharepoint: "microsoft", excel: "microsoft", hotmail: "microsoft",
  googleworkspace: "google", gsuite: "google", googlecloud: "google", gcp: "google", googledocs: "google", googlesheets: "google-sheets",
  twitter: "x", googlemail: "gmail",
};
/** Match "github", "github.com", "Google Workspace", "slack.com/apps" to a ready guide. */
export async function findGuide(q: string) {
  const n = norm(q);
  if (!n) return undefined;
  const all = [...libraryGuides(), ...(await generatedGuides())];
  // Products whose OAuth app is registered on a parent platform that already has a ready guide.
  const parent = ALIASES[n];
  if (parent) { const g = all.find((x) => x.slug === parent); if (g) return g; }
  const full = (g: GuideT) => g.meta.origin === "generated" ? [g.slug, norm(g.app)] : [g.slug, norm(g.app), norm(g.app.replace(/\s*\(.*\)/, "")), norm(g.website)];
  return all.find((g) => full(g).includes(n));
}
