"use client";
import Link from "next/link";
import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { D, DifficultyBadge, reviewColor } from "@/components/ui";
import Logo from "@/components/Logo";
import { RUBRIC, RUBRIC_NOTE } from "@/lib/rubric";
import type { GuideT } from "@/lib/schema";

type Card = Pick<GuideT, "slug" | "app" | "logo" | "category" | "difficulty" | "headline" | "quick"> & { generated: boolean };
const order = ["all", "easy", "medium", "hard"] as const;

export default function Library({ guides }: { guides: Card[] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const q = sp.get("level");
  const f = (order as readonly string[]).includes(q || "") ? (q as (typeof order)[number]) : "all";
  const [name, setName] = useState("");
  const setF = (o: (typeof order)[number]) => router.push(o === "all" ? "/" : `/?level=${o}`, { scroll: false });
  const n = name.trim().toLowerCase();
  const shown = guides.filter((g) => (f === "all" || g.difficulty === f) && (!n || g.app.toLowerCase().includes(n)));
  const ready = shown.filter((g) => !g.generated), live = shown.filter((g) => g.generated);
  return (
    <>
      <div className="mb-4 flex flex-wrap gap-2">
        {order.map((o) => {
          const n = o === "all" ? guides.length : guides.filter((g) => g.difficulty === o).length;
          const on = f === o;
          return (
            <button key={o} onClick={() => setF(o)} aria-pressed={on}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition ${on ? "border-primary bg-primary text-white" : "border-border bg-card text-neutral-700 hover:border-neutral-400"}`}>
              {o === "all" ? "All" : D[o].label} <span className={on ? "opacity-60" : "text-muted"}>{n}</span>
            </button>
          );
        })}
      </div>
      <details className="mb-4 text-sm text-neutral-600">
        <summary className="cursor-pointer select-none text-xs font-medium text-neutral-500 hover:text-foreground">How we rate difficulty</summary>
        <ul className="mt-2 max-w-2xl space-y-1.5">
          {RUBRIC.map((r) => <li key={r.level}><b className="text-foreground">{D[r.level].label}:</b> {r.rule}</li>)}
        </ul>
        <p className="mt-2 max-w-2xl text-xs text-neutral-500">{RUBRIC_NOTE}</p>
      </details>
      <input aria-label="Filter apps by name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Filter these apps by name"
        className="mb-8 h-10 w-full max-w-xs rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary" />
      {shown.length === 0 && <p className="py-10 text-center text-sm text-neutral-500">No guide matches. Type the app in the search box at the top and an agent will research it.</p>}
      {ready.length > 0 && <h2 className="mb-4 text-sm font-semibold">Checked guides <span className="font-normal text-muted">· researched from official docs, some steps run on real accounts</span></h2>}
      <Grid items={ready} />
      {live.length > 0 && <h2 className="mb-4 mt-12 text-sm font-semibold">Generated live <span className="font-normal text-muted">· built by the agent from each provider&apos;s docs, not hand-checked</span></h2>}
      <Grid items={live} />
    </>
  );
}

function Grid({ items }: { items: Card[] }) {
  if (!items.length) return null;
  return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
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
              <Stat k="Review" v={g.quick.review} cls={reviewColor(g.quick.review)} />
            </dl>
          </Link>
        ))}
      </div>
  );
}
const Stat = ({ k, v, cls = "" }: { k: string; v: string; cls?: string }) => (
  <div><dt className="text-[10px] font-medium uppercase tracking-wide text-neutral-500">{k}</dt><dd className={`text-[13px] font-semibold ${cls}`}>{v}</dd></div>
);
