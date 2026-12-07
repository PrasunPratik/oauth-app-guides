import { Suspense } from "react";
import { connection } from "next/server";
import GenerateBox from "@/components/GenerateBox";
import Library from "@/components/Library";
import { libraryGuides, generatedGuides } from "@/lib/store";

export default async function Home() {
  await connection();
  const cards = [...libraryGuides().map((g) => ({ g, generated: false })), ...(await generatedGuides()).filter((g) => g.meta.model !== "template").map((g) => ({ g, generated: true }))].map(({ g, generated }) => ({
    slug: g.slug, app: g.app, logo: g.logo, category: g.category, difficulty: g.difficulty, headline: g.headline, quick: g.quick, generated,
  }));
  return (
    <main>
      <section className="grid-bg border-b border-border">
        <div className="mx-auto max-w-6xl px-6 py-14 text-center">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">For developers building AI agents</p>
          <h1 className="mx-auto mt-4 max-w-3xl font-display text-4xl font-semibold tracking-tight sm:text-6xl">How hard is it to ship an <span className="bg-gradient-to-r from-[#0038d8] to-[#5b8cff] bg-clip-text text-transparent">OAuth app</span> for…</h1>
          <p className="mx-auto mt-4 max-w-2xl text-neutral-500">Before your users can connect an app, you may need your own OAuth app, approved by the provider. See whether that takes an hour or weeks, what can block approval, and what an agent can do for you.</p>
          <div className="mt-8 flex justify-center"><GenerateBox examples={["github","gmail","slack","hubspot","zoom","notion","shopify"].flatMap((k) => cards.filter((c) => c.slug === k)).map((c) => ({ slug: c.slug, app: c.app.replace(/ \(.*\)/, ""), logo: c.logo }))} /></div>
        </div>
      </section>
      <section id="library" className="mx-auto max-w-6xl px-6 py-12">
        <Suspense><Library guides={cards} /></Suspense>
      </section>
    </main>
  );
}
