"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Bot, Check, ChevronDown, ExternalLink, Hand, Hourglass, PartyPopper, Plug, TriangleAlert, User } from "lucide-react";
import { EvidenceTag } from "@/components/ui";
import type { GuideT } from "@/lib/schema";
import MockShot from "@/components/MockShot";
import ConnectStep from "@/components/ConnectStep";
import HandToAgent from "@/components/HandToAgent";
import type { connectInfo } from "@/lib/agentdoc";
import { agentCanDo } from "@/lib/methods";
import { upsertApp } from "@/lib/myapps";

type Step = GuideT["steps"][number];
type Mode = "manual" | "agent";
const instant = (w?: string) => !w || /^(instant|-|none)$/i.test(w.trim());
// Keep each step to one short line: the first sentence of its detail.
const oneLine = (t: string) => (t.match(/^.*?[.!?](\s|$)/)?.[0] ?? t).trim();

export type Note = { title: string; text: string };

// Every guide reads as the same few stages, so a long setup never looks long.
const APPROVAL = /(review|verif|submit|approv|distribut|publish|video|go live|production|launch|marketplace|directory|admin|audit|assessment|listing)/i;
const PERMS = /(scope|permission|redirect|callback|oauth|consent|feature|setting|url|token|api|enable|credential|client)/i;
function stagesOf(steps: Step[], KEYS: number, CONNECT: number, hasConnect: boolean) {
  const approve: number[] = [], rest: number[] = [];
  steps.forEach((st, k) => (k > 0 && APPROVAL.test(`${st.title} ${st.caption ?? ""}`) ? approve : rest).push(k));
  // Split the remaining steps in two, in order, at the permissions-like step nearest the middle.
  let cut = rest.length;
  if (rest.length > 3) {
    const mid = rest.length / 2;
    const hits = rest.map((k, i) => (PERMS.test(`${steps[k].title} ${steps[k].caption ?? ""}`) && i > 0 ? i : -1)).filter((i) => i > 0);
    cut = hits.length ? hits.reduce((x, y) => (Math.abs(y - mid) < Math.abs(x - mid) ? y : x)) : Math.ceil(mid);
  }
  return [
    { title: "Create the app", items: rest.slice(0, cut) },
    { title: "Set permissions", items: rest.slice(cut) },
    { title: "Get keys and connect", items: hasConnect ? [KEYS, CONNECT] : [] },
    { title: "Get approved", items: approve },
  ].filter((x) => x.items.length);
}
type Connect = { info: ReturnType<typeof connectInfo>; logo?: string; review: boolean; wait: string; consoleUrl?: string; setup?: string };

// The guide as one checklist: done steps fold to a tick, the current step opens with one line and one action,
// and "why you could get stuck" sits on the step it affects.
export default function StepPlayer({ steps, notes = {}, app = "the provider", slug = "", mock = true, ifBlocked, connect }: { steps: Step[]; notes?: Record<number, Note[]>; app?: string; slug?: string; mock?: boolean; ifBlocked?: string; connect?: Connect }) {
  const KEYS = steps.length, CONNECT = steps.length + 1;
  const total = steps.length + (connect ? 2 : 0);
  const KEY = `oauth-guides:done:${slug}`;
  const [done, setDone] = useState<number[]>([]);
  const [open, setOpen] = useState(0);
  const [mode, setModeS] = useState<Mode>("manual");
  const [stuck, setStuck] = useState(false);
  const [shot, setShot] = useState(true);
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let d: number[] = [];
    try { d = JSON.parse(localStorage.getItem(KEY) || "[]"); } catch {}
    const first = stagesOf(steps, KEYS, CONNECT, !!connect).flatMap((x) => x.items).find((k) => !d.includes(k)) ?? total - 1;
    setDone(d); setOpen(first); // eslint-disable-line react-hooks/set-state-in-effect -- read saved progress after hydration
    try { if (localStorage.getItem("oauth-guides:mode") === "agent") setModeS("agent"); } catch {}
  }, [KEY, total, steps, KEYS, CONNECT, connect]);
  useEffect(() => {
    const read = () => {
      if (location.hash === "#agent") { setModeS("agent"); box.current?.scrollIntoView({ block: "start" }); return; }
      const n = parseInt(location.hash.replace("#step-", ""), 10);
      if (n >= 1 && n <= total) { setOpen(n - 1); setStuck(false); }
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [total]);

  const setMode = (m: Mode) => { setModeS(m); try { localStorage.setItem("oauth-guides:mode", m); } catch {} };
  const stages = stagesOf(steps, KEYS, CONNECT, !!connect);
  const order = stages.flatMap((x) => x.items);
  const label = (k: number) => (k === CONNECT ? "Connect and test" : k === KEYS ? "Copy your keys" : steps[k].title);
  const save = (next: number[]) => {
    setDone(next);
    try { localStorage.setItem(KEY, JSON.stringify(next)); } catch {}
    if (!slug || !next.length) return;
    const left = order.find((x) => !next.includes(x));
    const review = !!connect?.review;
    upsertApp(left === undefined
      ? { slug, app, logo: connect?.logo, via: "Manual", href: `/guide/${slug}`, status: review ? "waiting" : "done", next: review ? `Approval: ${connect?.wait.toLowerCase()} wait. Test with your own account meanwhile.` : "Keys saved to Composio" }
      : { slug, app, logo: connect?.logo, via: "Manual", href: `/guide/${slug}#step-${left + 1}`, status: "needs_you", next: `Next: ${label(left)}` });
  };
  const pick = (k: number) => { setOpen(k); setStuck(false); setShot(true); };
  const finish = (k: number) => {
    const next = done.includes(k) ? done : [...done, k];
    save(next);
    pick(order.find((x) => !next.includes(x)) ?? k);
  };
  const count = Math.min(done.length, total);
  const allDone = count >= total;
  const current = stages.findIndex((x) => x.items.includes(open));

  return (
    <div ref={box} className="scroll-mt-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3">
        <div role="tablist" aria-label="Who does the setup" className="inline-flex rounded-xl bg-neutral-100 p-1 text-sm">
          <button role="tab" aria-selected={mode === "manual"} onClick={() => setMode("manual")} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 font-semibold ${mode === "manual" ? "bg-white shadow-sm" : "text-neutral-600"}`}><User className="h-4 w-4" />I&apos;ll do it</button>
          <button role="tab" aria-selected={mode === "agent"} onClick={() => setMode("agent")} className={`inline-flex min-h-9 items-center gap-1.5 rounded-lg px-3.5 font-semibold ${mode === "agent" ? "bg-violet-600 text-white shadow-sm" : "text-neutral-600"}`}><Bot className="h-4 w-4" />My agent does it</button>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <div className="h-2 w-32 overflow-hidden rounded-full bg-neutral-100"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${(count / total) * 100}%` }} /></div>
          <span className="font-medium">{allDone ? "All done" : `${stages.length} stages${connect?.setup ? ` · ${connect.setup}` : ""}`}</span><span className="sr-only">{count} of {total} done</span>
        </div>
      </div>

      {mode === "agent" && <div className="no-print mt-4"><HandToAgent app={app} slug={slug} /></div>}

      <ol className="mt-5 space-y-3">
        {stages.map((st, si) => {
          const stDone = st.items.every((x) => done.includes(x)), isCur = si === current;
          return (
            <li key={st.title} className={`rounded-2xl border bg-card ${isCur ? "border-neutral-300 shadow-sm" : "border-border"}`}>
              <button onClick={() => pick(isCur ? -1 : st.items.find((x) => !done.includes(x)) ?? st.items[0])} aria-expanded={isCur} className="flex w-full items-center gap-3 px-4 py-3.5 text-left">
                <span className={`grid h-8 w-8 shrink-0 place-items-center rounded-full text-sm font-semibold ${stDone ? "bg-emerald-500 text-white" : isCur ? "bg-primary text-white" : "bg-neutral-100 text-neutral-500"}`}>{stDone ? <Check className="h-4 w-4" /> : si + 1}</span>
                <span className="min-w-0 flex-1"><span className={`block font-semibold ${stDone ? "text-neutral-400" : ""}`}>{st.title}</span><span className="block text-xs text-neutral-500">{stDone ? "Done" : `${st.items.length} step${st.items.length > 1 ? "s" : ""}`}</span></span>
                {!stDone && st.items.some((x) => (notes[x] ?? []).length) && <TriangleAlert aria-label="Can block you" className="h-4 w-4 shrink-0 text-amber-500" />}
                {!stDone && st.items.some((x) => x < steps.length && !instant(steps[x].waitAfter)) && <Hourglass aria-label="Has a wait" className="h-4 w-4 shrink-0 text-amber-500" />}
                <ChevronDown className={`h-4 w-4 shrink-0 text-neutral-400 transition ${isCur ? "rotate-180" : ""}`} />
              </button>
              {isCur && (
              <ol className="space-y-2 border-t border-border p-3">
        {st.items.map((k) => {
          const isDone = done.includes(k), isOpen = open === k;
          const s = k < steps.length ? steps[k] : undefined;
          const byAgent = s ? agentCanDo(s) : k === CONNECT;
          const warn = notes[k] ?? [];
          return (
            <li key={k} id={`step-${k + 1}`} className={`scroll-mt-6 rounded-xl border transition ${isOpen ? "border-neutral-200 bg-white" : "border-transparent bg-neutral-50"}`}>
              <button onClick={() => pick(isOpen ? -1 : k)} aria-expanded={isOpen} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${isDone ? "bg-emerald-500 text-white" : isOpen ? "bg-neutral-950 text-white" : "bg-neutral-100 text-neutral-500"}`}>
                  {isDone ? <Check className="h-4 w-4" /> : k === CONNECT ? <Plug className="h-3.5 w-3.5" /> : st.items.indexOf(k) + 1}
                </span>
                <span className={`min-w-0 flex-1 font-medium ${isDone ? "text-neutral-400" : isOpen ? "text-foreground" : "text-neutral-600"}`}>{label(k)}</span>
                {!isDone && warn.length > 0 && <TriangleAlert aria-label="Can block you" className="h-4 w-4 shrink-0 text-amber-500" />}
                {!isDone && s && !instant(s.waitAfter) && <Hourglass aria-label="Has a wait" className="h-4 w-4 shrink-0 text-amber-500" />}
                {mode === "agent" && !isDone && k !== KEYS && (byAgent
                  ? <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-700"><Bot className="h-3 w-3" />Agent</span>
                  : <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-neutral-900 px-2 py-0.5 text-[11px] font-semibold text-white"><Hand className="h-3 w-3" />You</span>)}
              </button>

              {isOpen && (
                <div className="px-4 pb-4 sm:pl-14">
                  {s && (
                    <>
                      {s.caption && s.caption !== s.title && <p className="mb-1 text-xs font-medium text-neutral-500">{s.caption}</p>}
                      <p className="max-w-prose text-sm text-neutral-700">{oneLine(s.detail)}</p>
                      <div className="no-print mt-3 flex flex-wrap items-center gap-2">
                        {s.url && <a href={s.url} target="_blank" rel="noreferrer" className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-sm font-semibold text-white hover:bg-primary/90">Open page<ExternalLink className="h-3.5 w-3.5" /></a>}
                        {(s.image || mock) && <button onClick={() => setShot(!shot)} aria-expanded={shot} className="inline-flex min-h-9 items-center gap-1 rounded-lg border border-border px-3 text-sm font-medium hover:bg-neutral-50">{shot ? "Hide picture" : "Show where to click"}<ChevronDown className={`h-4 w-4 transition ${shot ? "rotate-180" : ""}`} /></button>}
                        <EvidenceTag e={s.verified ?? "unverified"} source={s.verified === "tested" ? undefined : s.source} />
                      </div>
                      {shot && (s.image ? (
                        <figure className="mt-3 overflow-x-auto rounded-xl border border-border bg-neutral-50">
                          <div className="relative min-w-[560px]">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={s.image} alt={`${label(k)}: where to click`} className="block w-full" />
                            {s.hotspot && (
                              <span className="hotspot absolute rounded-md border-2 border-primary bg-primary/10" aria-hidden style={{ left: `${s.hotspot.x}%`, top: `${s.hotspot.y}%`, width: `${s.hotspot.w}%`, height: `${s.hotspot.h}%` }}>
                                <span className="absolute -top-7 left-0 whitespace-nowrap rounded-md bg-primary px-2 py-1 text-xs font-semibold text-white">{s.hotspotLabel || "Click here"}</span>
                              </span>
                            )}
                          </div>
                        </figure>
                      ) : <MockShot step={s} app={app} />)}
                      {warn.map((n, j) => (
                        <p key={j} className="mt-3 max-w-prose rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900"><b className="font-semibold">Can block you: {n.title}.</b> {oneLine(n.text)}</p>
                      ))}
                      {!instant(s.waitAfter) && <p className="mt-3 flex items-center gap-2 text-sm font-medium text-amber-800"><Hourglass className="h-4 w-4" />Then wait {s.waitAfter}</p>}
                      {stuck && (
                        <div className="mt-3 max-w-prose rounded-lg border border-border bg-neutral-50 px-3 py-2 text-sm text-neutral-700">
                          <p><b className="font-semibold">Why:</b> {warn[0] ? warn[0].title : "the page may look different or you may be signed in to the wrong account"}.</p>
                          <p className="mt-1"><b className="font-semibold">Try:</b> {warn[0] ? oneLine(warn[0].text) : ifBlocked ? oneLine(ifBlocked) : `check ${app}'s docs or developer support.`}</p>
                        </div>
                      )}
                      <div className="no-print mt-4 flex items-center gap-2">
                        <button onClick={() => finish(k)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-neutral-950 px-4 text-sm font-semibold text-white hover:bg-neutral-800"><Check className="h-4 w-4" />{isDone ? "Done" : "Mark done"}</button>
                        {!isDone && <button onClick={() => setStuck(!stuck)} className="inline-flex min-h-9 items-center rounded-lg px-3 text-sm font-medium text-neutral-600 hover:bg-neutral-100">I&apos;m stuck</button>}
                      </div>
                    </>
                  )}

                  {k === KEYS && connect && (
                    <>
                      <p className="max-w-prose text-sm text-neutral-700">Copy the <b>client ID</b> and <b>client secret</b> from your {app} app. Keep the secret out of chats and code.</p>
                      <p className={`mt-3 flex items-center gap-2 text-sm font-medium ${connect.review ? "text-amber-800" : "text-emerald-700"}`}><Hourglass className="h-4 w-4" />{connect.review ? `Approval takes ${connect.wait.toLowerCase()}. You can test with your own account now.` : "No approval needed."}</p>
                      <div className="no-print mt-4"><button onClick={() => finish(k)} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-neutral-950 px-4 text-sm font-semibold text-white hover:bg-neutral-800"><Check className="h-4 w-4" />I have my keys</button></div>
                    </>
                  )}

                  {k === CONNECT && warn.map((n, j) => (
                    <p key={j} className="mb-3 max-w-prose rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900"><b className="font-semibold">Can block you: {n.title}.</b> {oneLine(n.text)}</p>
                  ))}
                  {k === CONNECT && connect && (
                    <ConnectStep app={app} logo={connect.logo} info={connect.info} n={total} review={connect.review} done={isDone} after={stages[si + 1]?.title} onDone={() => finish(k)} />
                  )}
                </div>
              )}
            </li>
          );
        })}
              </ol>
              )}
            </li>
          );
        })}
      </ol>
      {allDone && (
        <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="flex items-center gap-2 text-lg font-semibold text-emerald-900"><PartyPopper className="h-5 w-5" />Setup complete</p>
          <p className="mt-1 text-sm text-emerald-900">Your {app} OAuth app is ready{connect?.review ? " and sent for review" : ""}. Add its Client ID and secret to your agent or workflow, and your users can connect.</p>
          <Link href="/" className="mt-3 inline-flex rounded-lg bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Go to dashboard</Link>
        </div>
      )}
    </div>
  );
}
