import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { put, list } from "@vercel/blob";
import { Guide, GuideT } from "./schema";

const LIB = path.join(process.cwd(), "data", "guides");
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

const useBlob = () => !!process.env.BLOB_READ_WRITE_TOKEN;

export const libraryGuides = () => readDir(LIB).sort((a, b) => a.app.localeCompare(b.app));

/** Generated guides: Vercel Blob when a token is set (durable, shareable), else local disk. */
export async function generatedGuides(): Promise<GuideT[]> {
  if (!useBlob()) return readDir(GEN);
  try {
    const { blobs } = await list({ prefix: "generated/" });
    const out = await Promise.all(
      blobs.map(async (b) => {
        const r = await fetch(b.url, { cache: "no-store" });
        const parsed = Guide.safeParse(await r.json().catch(() => null));
        return parsed.success ? [parsed.data] : [];
      }),
    );
    return out.flat();
  } catch {
    return [];
  }
}

export async function getGuide(slug: string) {
  return libraryGuides().find((g) => g.slug === slug) ?? (await generatedGuides()).find((g) => g.slug === slug);
}

export async function saveGenerated(g: GuideT) {
  if (useBlob()) {
    await put(`generated/${g.slug}.json`, JSON.stringify(g), { access: "public", addRandomSuffix: false, allowOverwrite: true, contentType: "application/json" });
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
