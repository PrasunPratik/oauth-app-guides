import fs from "node:fs";
import path from "node:path";
import Link from "next/link";
import Markdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { ArrowLeft } from "lucide-react";

export const metadata = { title: "How we tested · OAuth Guides", description: "What was tested on real accounts, what came from sources, and what could not be verified." };

export default function Verification() {
  const md = fs.readFileSync(path.join(process.cwd(), "VERIFICATION.md"), "utf8");
  return (
    <main className="mx-auto w-full min-w-0 max-w-3xl px-6 py-8">
      <Link href="/" className="mb-5 inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-foreground"><ArrowLeft className="h-4 w-4" />All apps</Link>
      <article className="[&_h1]:mb-3 [&_h1]:mt-8 [&_h1]:text-2xl [&_h1]:font-semibold [&_h2]:mb-2 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:my-1 [&_p]:my-3 [&_p]:text-sm [&_p]:leading-relaxed [&_p]:text-neutral-700 [&_table]:my-4 [&_table]:block [&_table]:overflow-x-auto [&_table]:text-sm [&_td]:border [&_td]:border-border [&_td]:px-3 [&_td]:py-2 [&_th]:border [&_th]:border-border [&_th]:bg-neutral-50 [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-sm [&_ul]:text-neutral-700 [&_code]:rounded [&_code]:bg-neutral-100 [&_code]:px-1">
        <Markdown remarkPlugins={[remarkGfm]}>{md}</Markdown>
      </article>
    </main>
  );
}
