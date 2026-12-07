"use client";
/* eslint-disable @next/next/no-img-element */
import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Bot, Check, Hand, Hourglass, Plus } from "lucide-react";
import Logo from "@/components/Logo";
import { AI_TOOLS } from "@/components/AiToolPicker";
import { readApps, seedApps, type AppStatus, type MyApp } from "@/lib/myapps";

export const STATUS: Record<AppStatus, { label: string; Icon: typeof Check; pill: string; card: string }> = {
  needs_you: { label: "Needs you", Icon: Hand, pill: "bg-amber-100 text-amber-800", card: "text-amber-700" },
  agent: { label: "Agent working", Icon: Bot, pill: "bg-violet-100 text-violet-700", card: "text-violet-700" },
  waiting: { label: "Waiting for approval", Icon: Hourglass, pill: "bg-sky-100 text-sky-800", card: "text-sky-700" },
  done: { label: "Done", Icon: Check, pill: "bg-emerald-100 text-emerald-700", card: "text-emerald-700" },
};
const ORDER: AppStatus[] = ["needs_you", "agent", "waiting", "done"];
const ago = (iso: string) => {
  const m = Math.max(1, Math.round((Date.now() - new Date(iso).getTime()) / 60000));
  return m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`;
};
const LOGOS = [...new Set(AI_TOOLS.flatMap((t) => (t.logo ? [t.logo] : [])))];

export default function Dashboard({ firstName }: { firstName: string }) {
  const [apps, setApps] = useState<MyApp[] | null>(null);
  const [filter, setFilter] = useState<AppStatus | "all">("all");
  useEffect(() => { seedApps(); setApps(readApps()); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- saved apps live in the browser
  const list = (apps ?? []).filter((a) => filter === "all" || a.status === filter).sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || b.updated.localeCompare(a.updated));
  const count = (s: AppStatus) => (apps ?? []).filter((a) => a.status === s).length;

  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-neutral-500">Welcome back, {firstName}</p>
          <h1 className="mt-1 font-display text-3xl font-semibold tracking-tight">Your OAuth apps</h1>
          <p className="mt-1 text-neutral-600">Every app you&apos;ve started, on every platform. Pick up where you left off.</p>
        </div>
        <Link href="/guides" className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white hover:bg-primary/90"><Plus className="h-4 w-4" />Set up an app</Link>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ORDER.map((s) => {
          const { label, Icon, card } = STATUS[s];
          const on = filter === s;
          return (
            <button key={s} onClick={() => setFilter(on ? "all" : s)} aria-pressed={on} className={`rounded-2xl border bg-card p-4 text-left transition hover:border-neutral-300 ${on ? "border-neutral-900 ring-1 ring-neutral-900" : "border-border"}`}>
              <span className={`flex items-center gap-1.5 text-sm font-medium ${card}`}><Icon className="h-4 w-4" />{label}</span>
              <span className="mt-1 block font-display text-3xl font-semibold">{apps ? count(s) : "–"}</span>
            </button>
          );
        })}
      </div>

      <section className="mt-6 overflow-hidden rounded-2xl border border-border bg-card">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">{filter === "all" ? "All apps" : STATUS[filter].label}</h2>
          {filter !== "all" && <button onClick={() => setFilter("all")} className="text-sm font-medium text-primary hover:underline">Show all</button>}
        </div>
        {apps && list.length === 0 && (
          <div className="px-6 py-14 text-center">
            <p className="font-semibold">{filter === "all" ? "No apps yet" : "Nothing here"}</p>
            <p className="mt-1 text-sm text-neutral-600">Pick an app and follow its guide, or let your AI tool do it.</p>
            <Link href="/guides" className="mt-4 inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-sm font-semibold text-white"><Plus className="h-4 w-4" />Set up an app</Link>
          </div>
        )}
        <ul className="divide-y divide-border">
          {list.map((a) => {
            const st = STATUS[a.status];
            return (
              <li key={a.slug} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3.5 sm:flex-nowrap">
                <Logo src={a.logo} name={a.app} size={40} />
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold">{a.app}</p>
                    <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold ${st.pill}`}><st.Icon className="h-3 w-3" />{st.label}</span>
                  </div>
                  <p className="mt-0.5 text-sm text-neutral-600">{a.next}</p>
                  <p className="mt-0.5 text-xs text-neutral-400">{a.via} · {ago(a.updated)}</p>
                </div>
                <Link href={a.href} className={`ml-auto inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3.5 text-sm font-semibold ${a.status === "needs_you" ? "bg-neutral-950 text-white hover:bg-neutral-800" : "border border-border hover:bg-neutral-50"}`}>
                  {a.status === "needs_you" ? "Continue" : a.status === "done" ? "View" : "Open"}<ArrowRight className="h-4 w-4" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <Link href="/ai-tools" aria-label="Connect an AI tool over MCP" className="no-print fixed bottom-20 left-4 z-40 flex h-10 items-center gap-2 rounded-full border border-border bg-white py-1 pl-1.5 pr-4 text-sm font-medium shadow-lg hover:bg-neutral-50 md:bottom-5 md:left-auto md:right-44">
        <span className="flex -space-x-1.5">{LOGOS.map((src) => <img key={src} src={src} alt="" className="h-6 w-6 rounded-full object-cover ring-2 ring-white" />)}</span>
        Connect MCP
      </Link>
    </main>
  );
}
