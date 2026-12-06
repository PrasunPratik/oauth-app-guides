import fs from "node:fs";
import path from "node:path";
import os from "node:os";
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

export const libraryGuides = () => readDir(LIB).sort((a, b) => a.app.localeCompare(b.app));
export const generatedGuides = () => readDir(GEN);
export const getGuide = (slug: string) =>
  [...libraryGuides(), ...generatedGuides()].find((g) => g.slug === slug);

export function saveGenerated(g: GuideT) {
  fs.mkdirSync(GEN, { recursive: true });
  fs.writeFileSync(path.join(GEN, `${g.slug}.json`), JSON.stringify(g, null, 2));
}

const norm = (v: string) =>
  v.toLowerCase().trim().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0].replace(/\.(com|io|so|dev|app|co|net|org|ai)$/, "").replace(/[^a-z0-9]/g, "");
/** Match "github", "github.com", "Google Workspace", "slack.com/apps" to a ready guide. */
export function findGuide(q: string) {
  const n = norm(q);
  const first = norm(q.split(/\s+/)[0] || "");
  if (!n) return undefined;
  const all = [...libraryGuides(), ...generatedGuides()];
  const full = (g: GuideT) => [g.slug, norm(g.app), norm(g.website)];
  const loose = (g: GuideT) => [norm(g.app.split(/[\s(]/)[0])];
  return (
    all.find((g) => full(g).includes(n)) ||
    all.find((g) => full(g).includes(first) && first === n) ||
    all.find((g) => loose(g).includes(n) || loose(g).includes(first))
  );
}
