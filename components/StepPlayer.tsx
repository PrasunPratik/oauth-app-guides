"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bot, Check, Clock, ExternalLink, Hourglass, Plug } from "lucide-react";
import { EvidenceTag, WhoIcon } from "@/components/ui";
import type { GuideT } from "@/lib/schema";
import MockShot from "@/components/MockShot";
import ConnectStep from "@/components/ConnectStep";
import type { connectInfo } from "@/lib/agentdoc";

type Step = GuideT["steps"][number];
const instant = (w?: string) => !w || /^(instant|-|none)$/i.test(w.trim());

export type Note = { title: string; text: string };
export default function StepPlayer({ steps, notes = {}, app = "the provider", slug = "", mock = true, connect }: { steps: Step[]; notes?: Record<number, Note[]>; app?: string; slug?: string; mock?: boolean; connect?: { info: ReturnType<typeof connectInfo>; logo?: string; review: boolean } }) {
  const [i, setI] = useState(0);
  // The guide ends with one more step: connect your agent.
  const total = steps.length + (connect ? 1 : 0);
  const isConnect = !!connect && i === steps.length;
  const box = useRef<HTMLDivElement>(null);
  // Progress is kept in this browser only, per guide.
  const KEY = `oauth-guides:done:${slug}`;
  const [done, setDone] = useState<number[]>([]);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- read saved progress after hydration
  useEffect(() => { try { setDone(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {} }, [KEY]);
  const toggle = (k: number) => {
    const next = done.includes(k) ? done.filter((x) => x !== k) : [...done, k];
    setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    if (!done.includes(k) && k < total - 1) go(k + 1);
  };
  useEffect(() => {
    const read = (scroll: boolean) => {
      const n = parseInt(location.hash.replace("#step-", ""), 10);
      if (n >= 1 && n <= total) { setI(n - 1); if (scroll) box.current?.scrollIntoView({ block: "start" }); }
    };
    read(false);
    const h = () => read(true);
    window.addEventListener("hashchange", h);
    return () => window.removeEventListener("hashchange", h);
  }, [total]);
  const go = (n: number) => {
    const k = Math.max(0, Math.min(total - 1, n));
    setI(k);
    history.replaceState(null, "", `#step-${k + 1}`);
  };
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
      if (e.key === "ArrowRight") go(i + 1);
      if (e.key === "ArrowLeft") go(i - 1);
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  });
  const s = steps[Math.min(i, steps.length - 1)];
  const totalWait = steps.filter((x) => !instant(x.waitAfter)).length;
  const nextUp = Array.from({ length: total }, (_, k) => k).find((k) => !done.includes(k)) ?? -1;
  const label = (k: number) => (k === steps.length ? "Connect your agent" : steps[k].caption || steps[k].title);

  return (
    <div ref={box} className="scroll-mt-6">
    <div className="no-print mb-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <div className="h-1.5 w-32 overflow-hidden rounded-full bg-neutral-100"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${(Math.min(done.length, total) / total) * 100}%` }} /></div>
      <span className="font-medium">{Math.min(done.length, total)} of {total} done</span>
      {nextUp >= 0 ? <button onClick={() => go(nextUp)} className="inline-flex min-h-8 items-center text-left text-primary hover:underline">Next: step {nextUp + 1}, {label(nextUp)} →</button> : <span className="font-medium text-emerald-700">All steps done</span>}
    </div>
    <div className="grid min-w-0 max-w-full gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
      {/* Step rail */}
      <nav aria-label="Steps" className="min-w-0 max-w-full lg:sticky lg:top-6 lg:self-start">
        <ol aria-label="Step list" className="no-scrollbar flex min-w-0 max-w-full gap-1.5 overflow-x-auto pb-1 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0">
          {steps.map((x, k) => {
            const on = k === i;
            return (
              <li key={k} className="shrink-0 lg:shrink">
                <button onClick={() => go(k)} aria-current={on ? "step" : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm transition ${on ? "bg-neutral-950 text-white shadow-sm" : "text-neutral-600 hover:bg-neutral-100"}`}>
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${done.includes(k) ? "bg-emerald-500 text-white" : on ? "bg-white text-black" : "bg-neutral-100 text-neutral-500"}`}>{done.includes(k) ? <Check className="h-3.5 w-3.5" /> : k + 1}</span>
                  <span className="hidden min-w-0 flex-1 truncate lg:block">{x.caption || x.title}</span>
                  {x.verified === "tested" && <span title="Tested on a real account" className={`hidden h-1.5 w-1.5 shrink-0 rounded-full lg:block ${on ? "bg-emerald-400" : "bg-emerald-500"}`} />}
                  {notes[k]?.length ? <span title="Watch out on this step" className={`hidden h-4 w-4 shrink-0 place-items-center rounded-full text-[11px] font-bold lg:grid ${on ? "bg-amber-300 text-black" : "bg-amber-100 text-amber-800"}`}>!</span> : null}
                  {!instant(x.waitAfter) && <Hourglass className={`hidden h-3 w-3 shrink-0 lg:block ${on ? "text-amber-300" : "text-amber-500"}`} />}
                </button>
              </li>
            );
          })}
          {connect && (() => {
            const k = steps.length, on = i === k;
            return (
              <li className="shrink-0 lg:mt-1 lg:shrink lg:border-t lg:border-border lg:pt-1">
                <button onClick={() => go(k)} aria-current={on ? "step" : undefined}
                  className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition ${on ? "bg-neutral-950 text-white shadow-sm" : "text-violet-700 hover:bg-violet-50"}`}>
                  <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${done.includes(k) ? "bg-emerald-500 text-white" : on ? "bg-white text-black" : "bg-violet-100 text-violet-700"}`}>{done.includes(k) ? <Check className="h-3.5 w-3.5" /> : <Plug className="h-3.5 w-3.5" />}</span>
                  <span className="hidden min-w-0 flex-1 truncate lg:block">Connect your agent</span>
                </button>
              </li>
            );
          })()}
        </ol>
        <p className="mt-3 hidden px-2.5 text-xs text-neutral-400 lg:block">{total} steps{totalWait ? ` · ${totalWait} with a wait` : ""} · use ← → keys</p>
      </nav>

      {/* Active step */}
      <article aria-live="polite" className="min-w-0 max-w-full rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        {isConnect && connect ? (
          <>
            <ConnectStep app={app} logo={connect.logo} info={connect.info} n={total} review={connect.review} done={done.includes(steps.length)} onDone={() => { const all = Array.from({ length: total }, (_, k) => k); setDone(all); try { localStorage.setItem(KEY, JSON.stringify(all)); } catch {} }} />
            <div className="no-print mt-5 border-t border-border pt-4">
              <button onClick={() => go(i - 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-medium hover:bg-neutral-50"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Back</span></button>
            </div>
          </>
        ) : (<>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Step {i + 1} of {total}</span>
          <WhoIcon who={s.who} />
          <EvidenceTag e={s.verified ?? "unverified"} source={s.verified === "tested" ? undefined : s.source} />
          {s.agentTime && <Chip tone="measured" title="Measured: how long the click-through took when automated"><Bot className="h-3 w-3" />Measured {s.agentTime}</Chip>}
          {s.activeTime && <Chip title="Typical time for a person"><Clock className="h-3 w-3" />{s.activeTime}</Chip>}
        </div>
        <h3 className="mt-2 text-xl font-semibold leading-tight tracking-tight">{s.caption || s.title}</h3>
        <p className="mt-2 max-w-prose break-words text-sm leading-relaxed text-neutral-600">{s.detail}</p>
        {notes[i]?.map((n, k) => (
          <p key={k} className="mt-3 max-w-prose rounded-lg border-l-4 border-amber-400 bg-amber-50 px-3 py-2 text-sm text-neutral-800"><b className="font-semibold">Watch out: {n.title}.</b> {n.text}</p>
        ))}
        {s.url && (
          <a href={s.url} target="_blank" rel="noreferrer" className="no-print mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary/90">
            Open this page<ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}

        {!s.image && mock && <MockShot step={s} app={app} />}
        {s.image && (
          <figure className="mt-4 overflow-hidden rounded-xl border border-border bg-neutral-50">
            <div className="flex items-center gap-1.5 border-b border-border bg-white px-3 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-neutral-200" /><span className="h-2.5 w-2.5 rounded-full bg-neutral-200" /><span className="h-2.5 w-2.5 rounded-full bg-neutral-200" />
            </div>
            <div className="overflow-x-auto">
              <div className="relative min-w-[560px]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img key={s.image} src={s.image} alt={`${s.caption || s.title}: screenshot with the click target highlighted`} className="block w-full" />
                {s.hotspot && (
                  <span className="hotspot absolute rounded-md border-2 border-primary bg-primary/10" aria-hidden
                    style={{ left: `${s.hotspot.x}%`, top: `${s.hotspot.y}%`, width: `${s.hotspot.w}%`, height: `${s.hotspot.h}%` }}>
                    <span className="absolute -top-7 left-0 whitespace-nowrap rounded-md bg-primary px-2 py-1 text-xs font-semibold text-white">{s.hotspotLabel || "Click here"}</span>
                  </span>
                )}
              </div>
            </div>
          </figure>
        )}

        {!instant(s.waitAfter) && (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-sm font-medium text-amber-800">
            <Hourglass className="h-4 w-4" />Then wait: {s.waitAfter}
          </div>
        )}

        <div className="no-print mt-5 flex items-center justify-between border-t border-border pt-4">
          <button onClick={() => go(i - 1)} disabled={i === 0} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-30">
            <ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Back</span>
          </button>
          <div className="flex items-center gap-2">
            <button onClick={() => toggle(i)} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold ${done.includes(i) ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "border border-border hover:bg-neutral-50"}`}>
              <Check className="h-4 w-4" />{done.includes(i) ? "Done" : "Mark done"}
            </button>
            <button onClick={() => go(i + 1)} disabled={i === total - 1} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-neutral-950 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-30">
              Next<ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
        </>)}
      </article>
    </div>
    </div>
  );
}

const Chip = ({ children, tone, title }: { children: React.ReactNode; tone?: "measured"; title?: string }) => (
  <span title={title} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tone === "measured" ? "bg-emerald-100 text-emerald-800" : "bg-neutral-100 text-neutral-700"}`}>{children}</span>
);
