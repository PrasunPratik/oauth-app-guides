import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft, ChevronDown } from "lucide-react";
import { RUBRIC, RUBRIC_NOTE } from "@/lib/rubric";

export const metadata = { title: "How we tested · OAuth Guides", description: "What was tested on real accounts, what came from sources, and what could not be verified." };

export default function Verification() {
  const md = fs.readFileSync(path.join(process.cwd(), "VERIFICATION.md"), "utf8");
  const sections = md
    .split(/\n(?=# )/)
    .map((c) => {
      const [first, ...rest] = c.split("\n");
      return { title: first.replace(/^#\s*/, ""), body: rest.join("\n").trim() };
    })
    .filter((x) => x.body);
  return (
    <main className="mx-auto w-full min-w-0 max-w-3xl px-6 py-8">
      <Link href="/" className="-ml-2 mb-5 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm hover:bg-neutral-100 text-neutral-500 hover:text-foreground"><ArrowLeft className="h-4 w-4" />All apps</Link>
      <h1 className="mb-1 text-2xl font-semibold tracking-tight">How we tested</h1>
      <p className="mb-6 max-w-prose text-sm text-neutral-600">Each guide step is tagged <b>Tested</b> (run on a real account with a screenshot), <b>Sourced</b> (a provider doc was read) or <b>Unverified</b>. Below: what each check found, per provider. Scripts are in the repo under <code className="rounded bg-neutral-100 px-1">verification/</code>.</p>
      <h2 className="mb-2 text-sm font-semibold">How difficulty is rated</h2>
      <ul className="mb-6 max-w-prose list-disc space-y-1 pl-5 text-sm text-neutral-700">
        {RUBRIC.map((r) => <li key={r.level}><b className="capitalize">{r.level}:</b> {r.rule}</li>)}
      </ul>
      <p className="mb-6 max-w-prose text-xs text-neutral-500">{RUBRIC_NOTE}</p>
      <div className="space-y-3">
        {sections.map((sec, i) => (
          <details key={i} open={i === 0} className="group rounded-xl border border-border bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-semibold">{sec.title}<ChevronDown className="h-4 w-4 text-neutral-400 transition group-open:rotate-180" /></summary>
            <div className="border-t border-border p-4 [&_h2]:mb-2 [&_h2]:mt-5 [&_h2]:text-base [&_h2]:font-semibold [&_li]:my-1 [&_p]:my-2 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-neutral-700 [&_table]:my-3 [&_table]:block [&_table]:overflow-x-auto [&_table]:text-sm [&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-border [&_th]:bg-neutral-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-sm [&_ul]:text-neutral-700 [&_code]:rounded [&_code]:bg-neutral-100 [&_code]:px-1 [&_a]:text-primary [&_a]:underline">
              <Markdown remarkPlugins={[remarkGfm]}>{sec.body}</Markdown>
            </div>
          </details>
        ))}
      </div>
    </main>
  );
}
