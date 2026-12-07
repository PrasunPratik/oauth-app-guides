"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Bot, Check, Clock, ExternalLink, Hand, Hourglass, KeyRound, LifeBuoy, Plug, User } from "lucide-react";
import { EvidenceTag, WhoIcon } from "@/components/ui";
import type { GuideT } from "@/lib/schema";
import MockShot from "@/components/MockShot";
import ConnectStep from "@/components/ConnectStep";
import HandToAgent from "@/components/HandToAgent";
import type { connectInfo } from "@/lib/agentdoc";
import { appMethod, agentCanDo } from "@/lib/methods";

type Step = GuideT["steps"][number];
type Mode = "manual" | "agent";
const instant = (w?: string) => !w || /^(instant|-|none)$/i.test(w.trim());

export type Note = { title: string; text: string };
type Connect = { info: ReturnType<typeof connectInfo>; logo?: string; review: boolean; wait: string; consoleUrl?: string };

// One path through a guide: pick "Do it myself" or "My agent helps", follow the provider steps,
// get the client ID + secret (and approval), then connect the agent.
export default function StepPlayer({ steps, notes = {}, app = "the provider", slug = "", mock = true, ifBlocked, connect }: { steps: Step[]; notes?: Record<number, Note[]>; app?: string; slug?: string; mock?: boolean; ifBlocked?: string; connect?: Connect }) {
  const [i, setI] = useState(0);
  const [mode, setModeS] = useState<Mode>("manual");
  const [stuck, setStuck] = useState(false);
  // Provider steps, then "Get your keys", then "Connect your agent".
  const KEYS = steps.length, CONNECT = steps.length + 1;
  const total = steps.length + (connect ? 2 : 0);
  const box = useRef<HTMLDivElement>(null);
  // Progress and mode are kept in this browser only.
  const KEY = `oauth-guides:done:${slug}`;
  const [done, setDone] = useState<number[]>([]);
  useEffect(() => {
    try { setDone(JSON.parse(localStorage.getItem(KEY) || "[]")); } catch {} // eslint-disable-line react-hooks/set-state-in-effect -- read saved progress after hydration
    try { if (localStorage.getItem("oauth-guides:mode") === "agent") setModeS("agent"); } catch {}
  }, [KEY]);
  const setMode = (m: Mode) => { setModeS(m); try { localStorage.setItem("oauth-guides:mode", m); } catch {} };
  const save = (next: number[]) => { setDone(next); try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {} };
  const toggle = (k: number) => {
    const wasDone = done.includes(k);
    save(wasDone ? done.filter((x) => x !== k) : [...done, k]);
    if (!wasDone && k < total - 1) go(k + 1);
  };
  useEffect(() => {
    const read = (scroll: boolean) => {
      if (location.hash === "#agent") { setMode("agent"); box.current?.scrollIntoView({ block: "start" }); return; }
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
    setStuck(false); setI(k);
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
  const am = appMethod(slug).method;
  const agentVia = am === "browser" ? "in a browser" : am === "api" ? "through the API" : am === "cli" ? "from the command line" : "";

  const s = steps[Math.min(i, steps.length - 1)];
  const isKeys = !!connect && i === KEYS, isConnect = !!connect && i === CONNECT;
  const totalWait = steps.filter((x) => !instant(x.waitAfter)).length;
  const nextUp = Array.from({ length: total }, (_, k) => k).find((k) => !done.includes(k)) ?? -1;
  const label = (k: number) => (k === CONNECT && connect ? "Connect your agent" : k === KEYS && connect ? "Ready to connect" : steps[k].caption || steps[k].title);
  const agentStep = (st: Step) => agentCanDo(st);

  return (
    <div ref={box} className="scroll-mt-6">
      {/* The fork: same steps, two ways to go through them */}
      <div className="no-print mb-5 flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="How do you want to do it?" className="inline-flex rounded-xl bg-neutral-100 p-1 text-sm">
          <button role="tab" aria-selected={mode === "manual"} onClick={() => setMode("manual")} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 font-semibold ${mode === "manual" ? "bg-white shadow-sm" : "text-neutral-600"}`}><User className="h-4 w-4" />Do it myself</button>
          <button role="tab" aria-selected={mode === "agent"} onClick={() => setMode("agent")} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 font-semibold ${mode === "agent" ? "bg-violet-600 text-white shadow-sm" : "text-neutral-600"}`}><Bot className="h-4 w-4" />My agent helps</button>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
          <div className="h-1.5 w-28 overflow-hidden rounded-full bg-neutral-100"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${(Math.min(done.length, total) / total) * 100}%` }} /></div>
          <span className="font-medium">{Math.min(done.length, total)} of {total} done</span>
          {nextUp >= 0 ? <button onClick={() => go(nextUp)} className="inline-flex min-h-8 items-center text-left text-primary hover:underline">Next: {label(nextUp)} →</button> : <span className="font-medium text-emerald-700">All done</span>}
        </div>
      </div>

      {mode === "agent" && <div className="no-print mb-5"><HandToAgent app={app} slug={slug} /></div>}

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
                    {mode === "agent" && (agentStep(x) ? <Bot aria-label="Agent step" className={`hidden h-3.5 w-3.5 shrink-0 lg:block ${on ? "text-violet-300" : "text-violet-500"}`} /> : <Hand aria-label="Your step" className={`hidden h-3.5 w-3.5 shrink-0 lg:block ${on ? "text-amber-300" : "text-amber-600"}`} />)}
                    {x.verified === "tested" && <span title="Tested on a real account" className={`hidden h-1.5 w-1.5 shrink-0 rounded-full lg:block ${on ? "bg-emerald-400" : "bg-emerald-500"}`} />}
                    {notes[k]?.length ? <span title="Watch out on this step" className={`hidden h-4 w-4 shrink-0 place-items-center rounded-full text-[11px] font-bold lg:grid ${on ? "bg-amber-300 text-black" : "bg-amber-100 text-amber-800"}`}>!</span> : null}
                    {!instant(x.waitAfter) && <Hourglass className={`hidden h-3 w-3 shrink-0 lg:block ${on ? "text-amber-300" : "text-amber-500"}`} />}
                  </button>
                </li>
              );
            })}
            {connect && ([[KEYS, "Keys + approval", KeyRound, "text-neutral-800 hover:bg-neutral-100", "bg-neutral-200 text-neutral-700"], [CONNECT, "Connect your agent", Plug, "text-violet-700 hover:bg-violet-50", "bg-violet-100 text-violet-700"]] as const).map(([k, l, Icon, idle, dot], j) => {
              const on = i === k;
              return (
                <li key={k} className={`shrink-0 lg:shrink ${j === 0 ? "lg:mt-1 lg:border-t lg:border-border lg:pt-1" : ""}`}>
                  <button onClick={() => go(k)} aria-current={on ? "step" : undefined}
                    className={`flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-left text-sm font-medium transition ${on ? "bg-neutral-950 text-white shadow-sm" : idle}`}>
                    <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${done.includes(k) ? "bg-emerald-500 text-white" : on ? "bg-white text-black" : dot}`}>{done.includes(k) ? <Check className="h-3.5 w-3.5" /> : <Icon className="h-3.5 w-3.5" />}</span>
                    <span className="hidden min-w-0 flex-1 truncate lg:block">{l}</span>
                  </button>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 hidden px-2.5 text-xs text-neutral-400 lg:block">{total} steps{totalWait ? ` · ${totalWait} with a wait` : ""} · use ← → keys</p>
        </nav>

        {/* Active step */}
        <article aria-live="polite" className="min-w-0 max-w-full rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
          {isConnect && connect ? (
            <>
              <ConnectStep app={app} logo={connect.logo} info={connect.info} n={total} review={connect.review} done={done.includes(CONNECT)} onDone={() => save(Array.from({ length: total }, (_, k) => k))} />
              <div className="no-print mt-5 border-t border-border pt-4">
                <button onClick={() => go(i - 1)} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-medium hover:bg-neutral-50"><ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Back</span></button>
              </div>
            </>
          ) : isKeys && connect ? (
            <>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Step {i + 1} of {total}</span>
                <WhoIcon who="you" />
              </div>
              <h3 className="mt-2 text-xl font-semibold leading-tight tracking-tight">Ready to connect?</h3>
              <p className="mt-2 max-w-prose text-sm text-neutral-600">Check you have these before the last step.</p>
              <ul className="mt-3 max-w-prose space-y-2 text-sm text-neutral-700">
                <li className="flex gap-2.5"><KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" /><span>The <b>client ID</b> from your {app} app&apos;s settings.</span></li>
                <li className="flex gap-2.5"><KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-neutral-500" /><span>The <b>client secret</b>, saved somewhere safe. Never in a chat, a prompt or a repo{mode === "agent" ? ", and never given to your agent" : ""}.</span></li>
              </ul>
              {connect.consoleUrl && (
                <a href={connect.consoleUrl} target="_blank" rel="noreferrer" className="no-print mt-3 inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary/90">Open {app} developer console<ExternalLink className="h-3.5 w-3.5" /></a>
              )}
              <div className={`mt-4 flex items-start gap-2 rounded-xl border px-4 py-3 text-sm ${connect.review ? "border-amber-200 bg-amber-50 text-amber-900" : "border-emerald-200 bg-emerald-50 text-emerald-900"}`}>
                <Hourglass className="mt-0.5 h-4 w-4 shrink-0" />
                {connect.review
                  ? <span><b className="font-semibold">Approval wait: {connect.wait}.</b> You can connect and test with your own account now. Other users can sign in once {app} approves.</span>
                  : <span><b className="font-semibold">No approval needed.</b> The keys work as soon as the app is saved.</span>}
              </div>
              <Footer i={i} total={total} done={done.includes(i)} onBack={() => go(i - 1)} onNext={() => go(i + 1)} onToggle={() => toggle(i)} doneLabel="I have my keys" />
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

            {mode === "agent" && (agentStep(s) ? (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-violet-200 bg-violet-50 px-4 py-3 text-sm font-medium text-violet-900">
                <Bot className="h-4 w-4 shrink-0" />Your agent can do this step{agentVia ? ` (${agentVia})` : ""}.
              </div>
            ) : (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm font-medium text-amber-900">
                <Hand className="h-4 w-4 shrink-0" />Your turn. The agent waits here until you mark this done.
              </div>
            ))}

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

            {/* Stuck → what to do → back to the step */}
            <div className="no-print mt-4">
              <button onClick={() => setStuck(!stuck)} aria-expanded={stuck} className="inline-flex min-h-8 items-center gap-1.5 text-sm font-medium text-neutral-600 hover:text-foreground"><LifeBuoy className="h-4 w-4" />Stuck on this step?</button>
              {stuck && (
                <div className="mt-2 max-w-prose rounded-xl border border-border bg-neutral-50 p-4 text-sm text-neutral-700">
                  <ul className="list-disc space-y-1.5 pl-4">
                    {s.url && <li>Re-open the page and check you are signed in to the right {app} account.</li>}
                    {s.source && s.verified !== "tested" && <li>Compare with <a href={s.source} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">{app}&apos;s own docs</a>: screens change.</li>}
                    {ifBlocked && <li>{ifBlocked}</li>}
                    {!ifBlocked && <li>Ask {app}&apos;s developer support or forum, and include the exact error text.</li>}
                  </ul>
                </div>
              )}
            </div>

            <Footer i={i} total={total} done={done.includes(i)} onBack={() => go(i - 1)} onNext={() => go(i + 1)} onToggle={() => toggle(i)} />
          </>)}
        </article>
      </div>
    </div>
  );
}

const Footer = ({ i, total, done, onBack, onNext, onToggle, doneLabel = "Mark done" }: { i: number; total: number; done: boolean; onBack: () => void; onNext: () => void; onToggle: () => void; doneLabel?: string }) => (
  <div className="no-print mt-5 flex items-center justify-between border-t border-border pt-4">
    <button onClick={onBack} disabled={i === 0} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3.5 py-2 text-sm font-medium hover:bg-neutral-50 disabled:opacity-30">
      <ArrowLeft className="h-4 w-4" /><span className="hidden sm:inline">Back</span>
    </button>
    <div className="flex items-center gap-2">
      <button onClick={onToggle} className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg px-3.5 py-2 text-sm font-semibold ${done ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200" : "border border-border hover:bg-neutral-50"}`}>
        <Check className="h-4 w-4" />{done ? "Done" : doneLabel}
      </button>
      <button onClick={onNext} disabled={i === total - 1} className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg bg-neutral-950 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-30">
        Next<ArrowRight className="h-4 w-4" />
      </button>
    </div>
  </div>
);

const Chip = ({ children, tone, title }: { children: React.ReactNode; tone?: "measured"; title?: string }) => (
  <span title={title} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tone === "measured" ? "bg-emerald-100 text-emerald-800" : "bg-neutral-100 text-neutral-700"}`}>{children}</span>
);
