"use client";
import { useEffect, useRef, useState } from "react";
import { Bot, Check, FlaskConical, Hand, Loader2, Play, RotateCcw, User } from "lucide-react";
import type { GuideT } from "@/lib/schema";

type Step = GuideT["steps"][number];
type Row = { i: number; kind: "agent" | "handoff" | "done" | "stop"; text: string; note?: string };

// Prototype: replays THIS guide's own steps as an agent run. Nothing is executed and no provider account is touched.
export default function AgentRun({ app, steps, blocked }: { app: string; steps: Step[]; blocked?: string }) {
  const [open, setOpen] = useState(false);
  const [rows, setRows] = useState<Row[]>([]);
  const [pos, setPos] = useState(-1); // index of the step being worked
  const [waiting, setWaiting] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const label = (s: Step) => s.caption || s.title;

  function advance(next: number, acc: Row[]) {
    if (next >= steps.length) {
      setRows([...acc, { i: next, kind: "stop", text: "Stopped before the final submit. Nothing was created.", note: blocked }]);
      setPos(-1); setWaiting(false); return;
    }
    const s = steps[next];
    setPos(next);
    if (s.who === "you") {
      setRows([...acc, { i: next, kind: "handoff", text: label(s), note: s.detail }]);
      setWaiting(true); return;
    }
    timer.current = setTimeout(() => {
      const row: Row = { i: next, kind: "agent", text: label(s), note: s.agentTime ? `Measured ${s.agentTime} in a real browser run` : s.activeTime ? `About ${s.activeTime}, estimated` : undefined };
      const all = [...acc, row]; setRows(all); advance(next + 1, all);
    }, 900);
  }
  const start = () => { if (timer.current) clearTimeout(timer.current); setRows([]); setWaiting(false); advance(0, []); };
  const cont = () => {
    const updated = rows.map((r) => (r.kind === "handoff" && r.i === pos ? { ...r, kind: "done" as const } : r));
    setRows(updated); setWaiting(false); advance(pos + 1, updated);
  };
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const running = pos >= 0 && !waiting;

  return (
    <section className="no-print mt-8 rounded-2xl border border-dashed border-violet-300 bg-violet-50/40 p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold"><FlaskConical className="h-4 w-4 text-violet-600" />Watch an agent attempt this setup <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800">Prototype, simulated</span></p>
          <p className="mt-1 text-sm text-neutral-600">Replays this guide&apos;s steps: the agent does its part, then hands over to you. No account is touched and nothing is created.</p>
        </div>
        <button onClick={() => { setOpen(true); start(); }} className="inline-flex items-center gap-2 rounded-xl bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800">{open ? <RotateCcw className="h-4 w-4" /> : <Play className="h-4 w-4" />}{open ? "Replay" : "Run simulation"}</button>
      </div>
      {open && (
        <ol className="mt-4 space-y-2">
          {rows.map((r, k) => (
            <li key={k} className={`flex items-start gap-3 rounded-xl border p-3 text-sm ${r.kind === "handoff" ? "border-amber-300 bg-amber-50" : r.kind === "stop" ? "border-neutral-300 bg-white" : "border-border bg-white"}`}>
              <span className={`mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full ${r.kind === "agent" || r.kind === "done" ? "bg-emerald-100 text-emerald-700" : r.kind === "handoff" ? "bg-amber-200 text-amber-900" : "bg-neutral-200 text-neutral-700"}`}>
                {r.kind === "agent" ? <Bot className="h-3.5 w-3.5" /> : r.kind === "done" ? <Check className="h-3.5 w-3.5" /> : r.kind === "handoff" ? <Hand className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-medium">{r.kind === "agent" ? "Agent: " : r.kind === "handoff" ? "Handoff to you: " : r.kind === "done" ? "You did: " : ""}{r.text}</p>
                {r.note && <p className="mt-0.5 break-words text-xs text-neutral-600">{r.note}</p>}
                {r.kind === "handoff" && waiting && r.i === pos && <button onClick={cont} className="mt-2 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-black hover:bg-amber-400">I did it, continue</button>}
              </div>
            </li>
          ))}
          {running && <li className="flex items-center gap-2 pl-1 text-sm text-neutral-500"><Loader2 className="h-4 w-4 animate-spin" />Agent working on step {pos + 1} of {steps.length}…</li>}
          <li className="pl-1 text-xs text-neutral-500">Simulated from this guide&apos;s {app} steps. Real execution is not built: agents here research and plan, and a person signs in, accepts terms and submits.</li>
        </ol>
      )}
    </section>
  );
}
