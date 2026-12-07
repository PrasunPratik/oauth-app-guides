"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, Globe, Check, FileText, Sparkles } from "lucide-react";

type Ev = { type: string; message?: string; url?: string; slug?: string };

export default function GenerateBox({ examples = [], tryApps = [] }: { examples?: { slug: string; app: string; logo?: string }[]; tryApps?: string[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<Ev[]>([]);
  const [err, setErr] = useState("");

  const [name, setName] = useState("");
  async function run(e?: React.FormEvent, typed?: string) {
    e?.preventDefault();
    const query = (typed ?? q).trim();
    if (!query || busy) return;
    if (typed) setQ(typed);
    setName(query);
    setBusy(true); setErr(""); setLog([]);
    try {
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
      if (!res.ok && !res.headers.get("content-type")?.includes("ndjson")) {
        const j = await res.json().catch(() => null);
        setErr(j?.message || "Something went wrong. Try again."); setBusy(false); return;
      }
      const reader = res.body!.getReader();
      const dec = new TextDecoder();
      let buf = "";
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() || "";
        for (const l of lines.filter(Boolean)) {
          const ev: Ev = JSON.parse(l);
          if (ev.type === "error") { setErr(ev.message || "Failed"); setBusy(false); return; }
          if (ev.type === "done") { router.push(`/guide/${ev.slug}`); return; }
          setLog((p) => [...p, ev]);
        }
      }
    } catch { setErr("Network error. Try again."); setBusy(false); return; }
    setErr("The connection ended before the guide was ready. Try again; if it keeps happening, pick a ready guide.");
    setBusy(false);
  }

  return (
    <div className="w-full max-w-2xl text-left">
      <form onSubmit={run} className="flex items-center gap-2 rounded-2xl border border-border bg-white p-2 text-foreground shadow-sm focus-within:border-primary">
        <Search className="ml-3 h-4 w-4 text-muted" />
        <input aria-label="App name or website" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Any app, e.g. Asana or Xero" disabled={busy}
          className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-neutral-400" />
        <button disabled={busy || !q.trim()} className="inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-40 sm:px-5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Generate<span className="hidden sm:inline"> guide</span> <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>
      {!busy && (
        <>
          <ol className="mt-5 grid grid-cols-3 gap-2 text-sm">
            {[[Search, "1. Type any app", "Or paste its website"], [Globe, "2. Agent reads docs", "Live, about a minute"], [FileText, "3. Get your guide", "Steps, time, blockers"]].map(([Icon, t, d], i) => {
              const I = Icon as typeof Search;
              return <li key={i} className="flex flex-col items-center gap-1.5 rounded-xl border border-border bg-white/80 px-2 py-2.5 text-center sm:flex-row sm:gap-3 sm:px-3 sm:text-left"><span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-primary/10 text-primary"><I className="h-4 w-4" /></span><span><span className="block text-xs font-semibold sm:text-sm">{t as string}</span><span className="hidden text-xs text-neutral-500 sm:block">{d as string}</span></span></li>;
            })}
          </ol>
          {tryApps.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="inline-flex items-center gap-1 text-neutral-500"><Sparkles className="h-3.5 w-3.5 text-primary" />Made live by the agent:</span>
              {tryApps.map((t) => <button key={t} type="button" onClick={() => run(undefined, t)} className="min-h-9 rounded-full border border-primary/30 bg-primary/5 px-3 font-medium text-primary hover:bg-primary/10">{t}</button>)}
            </div>
          )}
          {examples.length > 0 && (
            <div className="mt-2 flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="text-neutral-500">Or open a ready one:</span>
              {examples.map((e) => (
                <a key={e.slug} href={`/guide/${e.slug}`} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-border bg-white py-1 pl-1.5 pr-3 font-medium hover:border-neutral-400">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {e.logo && <img src={e.logo} alt="" className="h-5 w-5 object-contain" />}{e.app}
                </a>
              ))}
            </div>
          )}
        </>
      )}
      {err && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}
      {(busy || log.length > 0) && !err && (() => {
        const read = log.some((l) => l.type === "fetch" || l.type === "source");
        const writing = log.filter((l) => l.type === "source").length >= 2;
        const stages = [["Finding " + name + "'s developer docs", true], ["Reading its OAuth pages", read], ["Writing your setup guide", writing]] as const;
        return (
          <div className="mt-4 rounded-2xl border border-border bg-white p-5 text-sm text-foreground shadow-sm">
            <p className="font-semibold">Generating the OAuth app guide for {name}</p>
            <ol className="mt-3 space-y-2">
              {stages.map(([t, on], i) => {
                const done = stages[i + 1]?.[1];
                return <li key={i} className={`flex items-center gap-2.5 ${on ? "" : "text-neutral-400"}`}>{done ? <Check className="h-4 w-4 text-emerald-600" /> : on ? <Loader2 className="h-4 w-4 animate-spin text-primary" /> : <span className="h-4 w-4 rounded-full border border-neutral-300" />}{t}</li>;
              })}
            </ol>
            {log.length > 0 && (
              <ul className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-neutral-500">
                {log.slice(-4).map((l, i) => (
                  <li key={i} className="flex items-start gap-2">
                    {l.type === "search" ? <Search className="mt-0.5 h-3 w-3 shrink-0" /> : <Globe className="mt-0.5 h-3 w-3 shrink-0" />}
                    <span className="truncate">{l.type === "search" ? `Searching: ${l.message}` : l.type === "fetch" ? `Opening: ${l.message}` : l.type === "source" ? `Read: ${l.message}` : l.message}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-neutral-500">Usually about a minute. The guide opens by itself when it is ready.</p>
          </div>
        );
      })()}
    </div>
  );
}
