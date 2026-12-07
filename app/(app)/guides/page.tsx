import { Suspense } from "react";
import { connection } from "next/server";
import GenerateBox from "@/components/GenerateBox";
import Library from "@/components/Library";
import { libraryGuides, generatedGuides } from "@/lib/store";

const HOW = [
  ["Pick an app", "Or type any app name."],
  ["See the time", "How long it takes, and if approval is needed."],
  ["Create the OAuth app", "Yourself, or with your AI tool."],
  ["Use it in your workflow", "Add the Client ID and secret to your agent."],
] as const;

export const metadata = { title: "Guides · OG" };

export default async function Guides() {
  await connection();
  const cards = [...libraryGuides().map((g) => ({ g, generated: false })), ...(await generatedGuides()).filter((g) => g.meta.model !== "template").map((g) => ({ g, generated: true }))].map(({ g, generated }) => ({
    slug: g.slug, app: g.app, logo: g.logo, category: g.category, difficulty: g.difficulty, headline: g.headline, quick: g.quick, generated,
  }));
  return (
    <main>
      <section className="grid-bg border-b border-border">
        <div className="mx-auto max-w-5xl px-6 py-10 text-center">
          <h1 className="mx-auto max-w-3xl font-display text-3xl font-semibold tracking-tight sm:text-4xl">Set up any app&apos;s <span className="text-primary">OAuth app</span>, step by step.</h1>
          <p className="mx-auto mt-3 max-w-xl text-neutral-600">See how long it takes, follow the steps, and know what to do if you get stuck.</p>
          <div className="mt-8 flex justify-center"><GenerateBox examples={["github","gmail","slack","hubspot","zoom","notion","shopify"].flatMap((k) => cards.filter((c) => c.slug === k)).map((c) => ({ slug: c.slug, app: c.app.replace(/ \(.*\)/, ""), logo: c.logo }))} /></div>
        </div>
      </section>
      <section className="mx-auto max-w-5xl px-6 pt-10">
        <h2 className="text-center text-xl font-semibold tracking-tight">How it works</h2>
        <ol className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {HOW.map(([t, d], i) => (
            <li key={t} className="rounded-2xl border border-border bg-card p-4">
              <span className="grid h-7 w-7 place-items-center rounded-full bg-primary text-xs font-semibold text-white">{i + 1}</span>
              <p className="mt-3 font-semibold">{t}</p>
              <p className="mt-1 text-sm text-neutral-600">{d}</p>
            </li>
          ))}
        </ol>
      </section>
      <section id="library" className="mx-auto max-w-5xl px-6 py-10">
        <Suspense><Library guides={cards} /></Suspense>
      </section>
    </main>
  );
}
