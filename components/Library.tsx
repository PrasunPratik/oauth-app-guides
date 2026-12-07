"use client";
import Link from "next/link";
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { BadgeCheck, ChevronDown } from "lucide-react";
import { D, DifficultyBadge, reviewColor } from "@/components/ui";
import Logo from "@/components/Logo";
import type { GuideT } from "@/lib/schema";
import { CATEGORIES, categoryOf, type Category } from "@/lib/categories";

type Card = Pick<GuideT, "slug" | "app" | "logo" | "category" | "difficulty" | "headline" | "quick"> & { generated: boolean };
type Row = Card & { cat: Category };
const order = ["all", "easy", "medium", "hard"] as const;
const PER_ROW = 4;

export default function Library({ guides }: { guides: Card[] }) {
  const sp = useSearchParams();
  const q0 = sp.get("level"), c0 = sp.get("cat");
  // Filters live in the URL. history.replaceState updates useSearchParams in place: instant, no server round-trip.
  const f: (typeof order)[number] = (order as readonly string[]).includes(q0 || "") ? (q0 as (typeof order)[number]) : "all";
  const cat = ((CATEGORIES as readonly string[]).includes(c0 || "") || c0 === "checked" ? c0 : "all") as Category | "checked" | "all";
  const [name, setName] = useState("");
  const go = (level: (typeof order)[number], c: Category | "checked" | "all") => {
    const p = new URLSearchParams();
    if (level !== "all") p.set("level", level);
    if (c !== "all") p.set("cat", c);
    history.replaceState(null, "", p.size ? `/?${p}#library` : "/#library");
    // Keep the filter bar where it is: if it has scrolled past the top, bring it back to the top, never further.
    const el = document.getElementById("lib-filters");
    if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: "start", behavior: "instant" });
  };

  const n = name.trim().toLowerCase();
  // Checked guides first inside every group.
  const all: Row[] = guides.map((g) => ({ ...g, cat: categoryOf(g.slug) })).sort((a, b) => Number(a.generated) - Number(b.generated) || a.app.localeCompare(b.app));
  const match = all.filter((g) => (f === "all" || g.difficulty === f) && (!n || g.app.toLowerCase().includes(n)));
  const cats = CATEGORIES.map((c) => ({ c, items: match.filter((g) => g.cat === c) })).filter((x) => x.items.length);
  const checked = match.filter((g) => !g.generated);
  const browsing = cat === "all" && !n;
  const list = cat === "checked" ? checked : cat === "all" ? match : match.filter((g) => g.cat === cat);

  const chip = (on: boolean) => `shrink-0 rounded-full px-3.5 py-1.5 text-sm font-medium transition ${on ? "bg-neutral-950 text-white" : "bg-neutral-100 text-neutral-700 hover:bg-neutral-200"}`;
  return (
    <>
      <div id="lib-filters" className="sticky top-0 z-20 -mx-6 mb-6 scroll-mt-0 border-b border-transparent bg-background/95 px-6 pb-3 pt-3 backdrop-blur">
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-xl font-semibold tracking-tight">Guides already made ({guides.length} apps)</h2>
        <div className="flex w-full gap-2 sm:w-auto sm:gap-3">
        <div className="relative shrink-0">
          <select aria-label="Difficulty" value={f} onChange={(e) => go(e.target.value as (typeof order)[number], cat)}
            className="h-10 w-full appearance-none rounded-lg border border-border bg-white pl-3 pr-9 text-sm outline-none focus:border-primary">
            {order.map((o) => <option key={o} value={o}>{o === "all" ? "Any difficulty" : D[o].label}</option>)}
          </select>
          <ChevronDown aria-hidden className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-neutral-500" />
        </div>
        <input aria-label="Filter apps by name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Filter by name"
          className="h-10 min-w-0 flex-1 rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary sm:w-52 sm:flex-none" />
        </div>
      </div>
      <div role="group" aria-label="Category" className="no-scrollbar -mx-6 flex gap-2 overflow-x-auto px-6 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        <button onClick={() => go(f, "all")} aria-pressed={cat === "all"} className={chip(cat === "all")}>All</button>
        <button onClick={() => go(f, "checked")} aria-pressed={cat === "checked"} className={chip(cat === "checked")}>Checked</button>
        {CATEGORIES.filter((c) => all.some((g) => g.cat === c)).map((c) => <button key={c} onClick={() => go(f, c)} aria-pressed={cat === c} className={chip(cat === c)}>{c}</button>)}
      </div>
      </div>
      <div className="min-h-screen">

      {list.length === 0 && <p className="py-10 text-center text-sm text-neutral-500">No guide matches. Type the app in the search box at the top and the agent will research it.</p>}

      {browsing ? (
        <>
          <Shelf title="Checked guides" note="Hand-checked, some steps run on real accounts" items={checked} onAll={() => go(f, "checked")} />
          {cats.map(({ c, items }) => <Shelf key={c} title={c} items={items} onAll={() => go(f, c)} />)}
        </>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{list.map((g) => <Tile key={g.slug} g={g} />)}</div>
      )}
      </div>
    </>
  );
}

// One category: a single row of a few apps, the rest one click away.
function Shelf({ title, note, items, onAll }: { title: string; note?: string; items: Row[]; onAll: () => void }) {
  if (!items.length) return null;
  return (
    <section className="mb-9">
      <div className="mb-3 flex items-baseline justify-between gap-3">
        <h3 className="text-base font-semibold">{title}{note && <span className="ml-2 text-sm font-normal text-neutral-500">{note}</span>}</h3>
        {items.length > PER_ROW && <button onClick={onAll} className="-my-2 inline-flex min-h-10 shrink-0 items-center text-sm font-medium text-primary hover:underline">See all {items.length} →</button>}
      </div>
      <div className="no-scrollbar -mx-6 flex snap-x gap-3 overflow-x-auto px-6 pb-1 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
        {items.slice(0, PER_ROW).map((g) => <div key={g.slug} className="w-64 shrink-0 snap-start sm:w-auto"><Tile g={g} /></div>)}
      </div>
    </section>
  );
}

function Tile({ g }: { g: Row }) {
  const review = g.quick.review === "Unknown" ? "No review found" : g.quick.review === "None" ? "No review" : `Review ${g.quick.review.toLowerCase()}`;
  return (
    <Link href={`/guide/${g.slug}`} className="flex h-full flex-col rounded-2xl border border-border bg-card p-4 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_8px_30px_-12px_rgba(0,56,216,0.25)]">
      <div className="flex items-center gap-2.5">
        <Logo src={g.logo} name={g.app} size={32} />
        <span className="min-w-0 flex-1 truncate font-semibold">{g.app.replace(/ \(.*\)/, "")}</span>
        {!g.generated && <BadgeCheck aria-label="Checked guide" className="h-4 w-4 shrink-0 text-emerald-600" />}
      </div>
      <div className="mt-3 flex items-center justify-between gap-2 text-xs">
        <DifficultyBadge d={g.difficulty} />
        <span className="text-neutral-500">{g.quick.setup}</span>
      </div>
      <p className={`mt-2 text-xs font-medium ${g.quick.review === "Unknown" ? "text-neutral-500" : reviewColor(g.quick.review)}`}>{review}</p>
    </Link>
  );
}
