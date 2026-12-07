"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { D, DifficultyBadge, reviewColor, reviewLabel } from "@/components/ui";
import Logo from "@/components/Logo";
import { RUBRIC, RUBRIC_NOTE } from "@/lib/rubric";
import type { GuideT } from "@/lib/schema";
import { CATEGORIES, categoryOf, type Category } from "@/lib/categories";

type Card = Pick<GuideT, "slug" | "app" | "logo" | "category" | "difficulty" | "headline" | "quick"> & { generated: boolean };
const order = ["all", "easy", "medium", "hard"] as const;

export default function Library({ guides }: { guides: Card[] }) {
  const sp = useSearchParams();
  const q0 = sp.get("level"), c0 = sp.get("cat");
  // Filters change instantly in the browser; the URL is updated for sharing without asking the server to re-render.
  const [f, setLevel] = useState<(typeof order)[number]>((order as readonly string[]).includes(q0 || "") ? (q0 as (typeof order)[number]) : "all");
  const [cat, setCat] = useState<Category | "all">((CATEGORIES as readonly string[]).includes(c0 || "") ? (c0 as Category) : "all");
  const [name, setName] = useState("");
  // Links that change the query (the Assistant, "Easy apps" links) still update the filters.
  useEffect(() => {
    if ((order as readonly string[]).includes(q0 || "")) setLevel(q0 as (typeof order)[number]); else if (!q0) setLevel("all");
    if ((CATEGORIES as readonly string[]).includes(c0 || "")) setCat(c0 as Category); else if (!c0) setCat("all");
  }, [q0, c0]);
  const go = (level: (typeof order)[number], c: Category | "all") => {
    setLevel(level); setCat(c);
    const p = new URLSearchParams();
    if (level !== "all") p.set("level", level);
    if (c !== "all") p.set("cat", c);
    history.replaceState(null, "", p.size ? `/?${p}#library` : "/#library");
  };
  const n = name.trim().toLowerCase();
  const withCat = guides.map((g) => ({ ...g, cat: categoryOf(g.slug) }));
  const shown = withCat.filter((g) => (f === "all" || g.difficulty === f) && (cat === "all" || g.cat === cat) && (!n || g.app.toLowerCase().includes(n)));
  const ready = shown.filter((g) => !g.generated), live = shown.filter((g) => g.generated);
  const cats = CATEGORIES.map((c) => ({ c, k: withCat.filter((g) => g.cat === c).length })).filter((x) => x.k > 0);
  const chip = (on: boolean) => `shrink-0 rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${on ? "border-neutral-950 bg-neutral-950 text-white" : "border-border bg-card text-neutral-700 hover:border-neutral-400"}`;
  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-3">
        <h2 className="mr-auto text-lg font-semibold tracking-tight">Browse {guides.length} apps</h2>
        <input aria-label="Filter apps by name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Filter by name"
          className="h-10 w-full rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary sm:w-56" />
      </div>
      <div role="group" aria-label="Category" className="-mx-6 mb-3 flex gap-2 overflow-x-auto px-6 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
        <button onClick={() => go(f, "all")} aria-pressed={cat === "all"} className={chip(cat === "all")}>All categories</button>
        {cats.map(({ c, k }) => <button key={c} onClick={() => go(f, c)} aria-pressed={cat === c} className={chip(cat === c)}>{c} <span className="opacity-50">{k}</span></button>)}
      </div>
      <div className="mb-8 flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-neutral-500">Difficulty:</span>
        {order.map((o) => {
          const on = f === o;
          return (
            <button key={o} onClick={() => go(o, cat)} aria-pressed={on}
              className={`rounded-full border px-3 py-1 text-xs font-medium transition ${on ? "border-primary bg-primary text-white" : "border-border bg-card text-neutral-700 hover:border-neutral-400"}`}>
              {o === "all" ? "Any" : D[o].label}
            </button>
          );
        })}
        <details className="ml-1 text-sm text-neutral-600">
          <summary className="cursor-pointer select-none text-xs font-medium text-neutral-500 hover:text-foreground">How we rate it</summary>
          <ul className="mt-2 max-w-2xl space-y-1.5">
            {RUBRIC.map((r) => <li key={r.level}><b className="text-foreground">{D[r.level].label}:</b> {r.rule}</li>)}
          </ul>
          <p className="mt-2 max-w-2xl text-xs text-neutral-500">{RUBRIC_NOTE}</p>
        </details>
      </div>
      {shown.length === 0 && <p className="py-10 text-center text-sm text-neutral-500">No guide matches. Type the app in the search box at the top and an agent will research it.</p>}
      {ready.length > 0 && <h3 className="mb-4 text-sm font-semibold">Checked guides <span className="font-normal text-muted">· researched from official docs, some steps run on real accounts</span></h3>}
      <Grid items={ready} />
      {live.length > 0 && <h3 className="mb-1 mt-12 text-sm font-semibold">Generated by the agent <span className="font-normal text-muted">· built live from each provider&apos;s own docs, not hand-checked</span></h3>}
      {cat === "all" && !n
        ? CATEGORIES.map((c) => { const items = live.filter((g) => g.cat === c); return items.length ? (
            <section key={c} className="mt-6">
              <button onClick={() => go(f, c)} className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-500 hover:text-primary">{c} <span className="font-normal">· {items.length} →</span></button>
              <Compact items={items} />
            </section>) : null; })
        : <div className="mt-4"><Compact items={live} /></div>}
    </>
  );
}

function Grid({ items }: { items: Card[] }) {
  if (!items.length) return null;
  return (
      <div className="mb-2 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((g) => (
          <Link key={g.slug} href={`/guide/${g.slug}`}
            className={`group flex flex-col rounded-2xl border border-border bg-card p-5 transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-[0_8px_30px_-12px_rgba(0,56,216,0.25)]`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2.5">
                <Logo src={g.logo} name={g.app} size={36} />
                <h3 className="truncate text-[15px] font-semibold leading-tight">{g.app.replace(/ \(.*\)/, "")}</h3>
                {g.generated && <span title="Built live by a quick-scan agent. A first pass, not hand-checked." className="shrink-0 rounded bg-neutral-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-neutral-500">Quick scan</span>}
              </div>
              <DifficultyBadge d={g.difficulty} />
            </div>
            <p className="mt-3 line-clamp-2 text-[13px] leading-relaxed text-neutral-600">{g.headline}</p>
            <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-border pt-3.5">
              <Stat k="Setup" v={g.quick.setup} />
              <Stat k="Wait" v={g.quick.wait} />
              <Stat k="Review" v={reviewLabel(g.quick.review)} cls={reviewColor(g.quick.review)} />
            </dl>
          </Link>
        ))}
      </div>
  );
}
// Generated guides: one compact row each, so a long list stays scannable.
function Compact({ items }: { items: Card[] }) {
  if (!items.length) return null;
  return (
    <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {items.map((g) => (
        <Link key={g.slug} href={`/guide/${g.slug}`} className="flex min-w-0 items-center gap-3 rounded-xl border border-border bg-card px-3 py-2.5 transition hover:border-primary/40">
          <Logo src={g.logo} name={g.app} size={28} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-semibold">{g.app}</span>
            <span className={`block text-xs ${g.quick.review === "Unknown" ? "text-neutral-500" : reviewColor(g.quick.review)}`}>{g.quick.review === "Unknown" ? "No review found in docs" : `Review ${g.quick.review.toLowerCase()}`}</span>
          </span>
          <DifficultyBadge d={g.difficulty} />
        </Link>
      ))}
    </div>
  );
}

const Stat = ({ k, v, cls = "" }: { k: string; v: string; cls?: string }) => (
  <div><dt className="text-[10px] font-medium uppercase tracking-wide text-neutral-500">{k}</dt><dd className={`text-[13px] font-semibold ${cls}`}>{v}</dd></div>
);
