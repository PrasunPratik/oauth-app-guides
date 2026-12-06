"use client";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { D, DifficultyBadge, reviewColor } from "@/components/ui";
import Logo from "@/components/Logo";
import type { GuideT } from "@/lib/schema";

type Card = Pick<GuideT, "slug" | "app" | "logo" | "category" | "difficulty" | "headline" | "quick"> & { generated: boolean };
const order = ["all", "easy", "medium", "hard"] as const;

export default function Library({ guides }: { guides: Card[] }) {
  const router = useRouter();
  const sp = useSearchParams();
  const q = sp.get("level");
  const f = (order as readonly string[]).includes(q || "") ? (q as (typeof order)[number]) : "all";
  const setF = (o: (typeof order)[number]) => router.replace(o === "all" ? "/" : `/?level=${o}`, { scroll: false });
  const shown = guides.filter((g) => f === "all" || g.difficulty === f);
  return (
    <>
      <div className="mb-6 flex flex-wrap gap-2">
        {order.map((o) => {
          const n = o === "all" ? guides.length : guides.filter((g) => g.difficulty === o).length;
          const on = f === o;
          return (
            <button key={o} onClick={() => setF(o)} aria-pressed={on}
              className={`rounded-full border px-3.5 py-1.5 text-sm font-medium transition ${on ? "border-primary bg-primary text-white" : "border-border bg-card text-neutral-700 hover:border-neutral-400"}`}>
              {o === "all" ? "All" : D[o].label} <span className={on ? "opacity-60" : "text-muted"}>{n}</span>
            </button>
          );
        })}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((g) => (
          <Link key={g.slug} href={`/guide/${g.slug}`}
            className={`group relative flex flex-col rounded-2xl border border-border border-l-4 ${D[g.difficulty].border} bg-card p-5 transition hover:-translate-y-0.5 hover:shadow-lg`}>
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Logo src={g.logo} name={g.app} />
                <h3 className="font-display text-xl font-semibold leading-tight">{g.app.replace(/ \(.*\)/, "")}</h3>
              </div>
              <DifficultyBadge d={g.difficulty} />
            </div>
            <p className="mt-3 text-[15px] leading-snug text-neutral-700">{g.headline}</p>
            <dl className="mt-5 grid grid-cols-3 gap-2 border-t border-border pt-4">
              <Stat k="Setup" v={g.quick.setup} />
              <Stat k="Wait" v={g.quick.wait} />
              <Stat k="Review" v={g.quick.review} cls={reviewColor(g.quick.review)} />
            </dl>
          </Link>
        ))}
      </div>
    </>
  );
}
const Stat = ({ k, v, cls = "" }: { k: string; v: string; cls?: string }) => (
  <div><dt className="text-xs font-medium uppercase tracking-wide text-neutral-500">{k}</dt><dd className={`mt-0.5 text-sm font-semibold ${cls}`}>{v}</dd></div>
);
