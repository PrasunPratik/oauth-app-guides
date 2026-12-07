"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2, Search, Globe } from "lucide-react";

type Ev = { type: string; message?: string; url?: string; slug?: string };

export default function GenerateBox({ examples = [] }: { examples?: { slug: string; app: string; logo?: string }[] }) {
  const router = useRouter();
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState<Ev[]>([]);
  const [err, setErr] = useState("");

  async function run(e: React.FormEvent) {
    e.preventDefault();
    if (!q.trim() || busy) return;
    setBusy(true); setErr(""); setLog([]);
    try {
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query: q }) });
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
        <input aria-label="App name or website" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Any app or website, e.g. Asana" disabled={busy}
          className="h-12 min-w-0 flex-1 bg-transparent text-base outline-none placeholder:text-neutral-400" />
        <button disabled={busy || !q.trim()} className="inline-flex h-12 shrink-0 items-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 text-sm font-semibold text-white disabled:opacity-40 sm:px-5">
          {busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Get guide <ArrowRight className="h-4 w-4" /></>}
        </button>
      </form>
      {examples.length > 0 && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-sm">
          <span className="text-neutral-500">Ready guides:</span>
          {examples.map((e) => (
            <a key={e.slug} href={`/guide/${e.slug}`} className="inline-flex items-center gap-1.5 rounded-full border border-border bg-white py-1 pl-1.5 pr-3 font-medium hover:border-neutral-400">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {e.logo && <img src={e.logo} alt="" className="h-5 w-5 object-contain" />}{e.app}
            </a>
          ))}
        </div>
      )}
      <p className="mt-3 text-center text-sm text-neutral-500">Not in the list? Type any app or website and an agent reads its developer docs and writes a guide live, usually in under a minute.</p>
      {err && <p role="alert" className="mt-3 rounded-xl bg-red-50 px-4 py-3 text-sm text-red-700">{err}</p>}
      {(busy || log.length > 0) && !err && (
        <div className="mt-3 rounded-2xl border border-border bg-white p-4 text-sm text-foreground">
          <p className="mb-2 text-xs font-medium uppercase tracking-wide text-neutral-500">Researching</p>
          <ul className="space-y-1.5">
            {log.slice(-8).map((l, i) => (
              <li key={i} className="flex items-start gap-2">
                {l.type === "search" ? <Search className="mt-0.5 h-3 w-3 shrink-0 text-muted" /> : <Globe className="mt-0.5 h-3 w-3 shrink-0 text-muted" />}
                <span className="truncate">{l.type === "search" ? `Searching: ${l.message}` : l.type === "fetch" ? `Opening: ${l.message}` : l.type === "source" ? `Read: ${l.message}` : l.message}</span>
              </li>
            ))}
            {busy && <li className="text-neutral-500">Usually takes one to a few minutes.</li>}
          </ul>
        </div>
      )}
    </div>
  );
}
