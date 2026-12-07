// Rebuilds the agent-generated guides into data/generated so they ship with the app (no storage service needed).
// Usage: npx tsx scripts/regen-generated.ts <slugs.json>
import fs from "fs";
import path from "path";
import { extractGuide } from "../lib/extractive";

const slugs: string[] = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const OUT = path.join(process.cwd(), "data", "generated");
fs.mkdirSync(OUT, { recursive: true });
const todo = slugs.filter((s) => !fs.existsSync(path.join(OUT, s + ".json")));
let ok = 0, fail = 0;
async function one(slug: string) {
  const q = slug.replace(/-/g, " ");
  try {
    const g = await Promise.race([extractGuide(q, () => {}), new Promise<never>((_, r) => setTimeout(() => r(new Error("timeout")), 120_000))]);
    fs.writeFileSync(path.join(OUT, g.slug + ".json"), JSON.stringify(g, null, 2) + "\n");
    ok++; console.log(`OK   ${slug} -> ${g.slug} (${g.steps.length} steps)`);
  } catch (e) { fail++; console.log(`FAIL ${slug}: ${(e as Error).message.slice(0, 100)}`); }
}
const queue = [...todo];
await Promise.all(Array.from({ length: 4 }, async () => { while (queue.length) await one(queue.shift()!); }));
console.log(`\n${ok} ok, ${fail} failed, ${slugs.length - todo.length} already there`);
