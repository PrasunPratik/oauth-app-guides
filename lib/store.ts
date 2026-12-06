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
  v.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0].replace(/\.(com|io|so|dev|app|co|net|org|ai)$/, "").replace(/[^a-z0-9]/g, "");
/** Match "github", "github.com", "Google Workspace", "slack.com/apps" to a ready guide. */
export async function findGuide(q: string) {
  const n = norm(q);
  const first = norm(q.split(/\s+/)[0] || "");
  if (!n) return undefined;
  const all = [...libraryGuides(), ...(await generatedGuides())];
  const full = (g: GuideT) => [g.slug, norm(g.app), norm(g.website)];
  const loose = (g: GuideT) => [norm(g.app.split(/[\s(]/)[0])];
  return (
    all.find((g) => full(g).includes(n)) ||
    all.find((g) => full(g).includes(first) && first === n) ||
    all.find((g) => loose(g).includes(n) || loose(g).includes(first))
  );
}
