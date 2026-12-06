"use client";
import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Check, Copy, Loader2, Send, Sparkles, X } from "lucide-react";

type Msg = { role: "you" | "bot"; text: string; links?: { label: string; href: string }[]; copy?: { label: string; text: string }[] };
const IDEAS = ["Which apps need no review?", "Compare Slack and HubSpot", "Open step 3 of Google Drive", "Draft a scope justification for Zoom", "Scan Pipedrive"];

export default function Assistant() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [busy, setBusy] = useState(false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [copied, setCopied] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const push = (m: Msg) => { setMsgs((p) => [...p, m]); setTimeout(() => end.current?.scrollIntoView({ behavior: "smooth" }), 30); };

  async function generate(query: string) {
    push({ role: "bot", text: `Scanning ${query}…` });
    try {
      const res = await fetch("/api/generate", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ query }) });
      if (!res.ok && !res.headers.get("content-type")?.includes("ndjson")) { const j = await res.json().catch(() => null); push({ role: "bot", text: j?.message || "That did not work. Try again." }); return; }
      const reader = res.body!.getReader(); const dec = new TextDecoder(); let buf = "";
      for (;;) {
        const { done, value } = await reader.read(); if (done) break;
        buf += dec.decode(value, { stream: true });
        const lines = buf.split("\n"); buf = lines.pop() || "";
        for (const l of lines.filter(Boolean)) {
          const ev = JSON.parse(l);
          if (ev.type === "error") { push({ role: "bot", text: ev.message }); return; }
          if (ev.type === "done") { push({ role: "bot", text: "Done. Opening the guide.", links: [{ label: "Open guide", href: `/guide/${ev.slug}` }] }); router.push(`/guide/${ev.slug}`); return; }
        }
      }
    } catch { push({ role: "bot", text: "Network error. Try again." }); }
  }

  async function send(prompt: string) {
    const p = prompt.trim(); if (!p || busy) return;
    setQ(""); setBusy(true); push({ role: "you", text: p });
    try {
      const r = await (await fetch("/api/assistant", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt: p }) })).json();
      push({ role: "bot", text: r.reply, links: r.links, copy: r.copy });
      if (r.action?.type === "navigate") router.push(r.action.href);
      if (r.action?.type === "generate") await generate(r.action.query);
    } catch { push({ role: "bot", text: "Something went wrong. Try again." }); }
    setBusy(false);
  }

  return (
    <div className="no-print fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] right-3 z-50 sm:bottom-4 sm:right-4 flex flex-col items-end gap-3">
      {open && (
        <div className="flex h-[min(34rem,calc(100dvh-6rem))] w-[min(24rem,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
          <div className="flex items-center justify-between border-b border-border px-4 py-3">
            <div><p className="text-sm font-semibold">Assistant</p><p className="text-xs text-neutral-500">Does tasks in this app. Never touches provider accounts.</p></div>
            <button onClick={() => setOpen(false)} aria-label="Close assistant" className="rounded-lg p-1.5 text-neutral-500 hover:bg-neutral-100"><X className="h-4 w-4" /></button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
            {msgs.length === 0 && (
              <div className="space-y-2">
                <p className="text-neutral-600">Type what you want done:</p>
                {IDEAS.map((i) => <button key={i} onClick={() => send(i)} className="block w-full rounded-xl border border-border px-3 py-2 text-left hover:bg-neutral-50">{i}</button>)}
              </div>
            )}
            {msgs.map((m, i) => (
              <div key={i} className={m.role === "you" ? "flex justify-end" : ""}>
                <div className={`max-w-[92%] whitespace-pre-wrap break-words rounded-2xl px-3 py-2 ${m.role === "you" ? "bg-black text-white" : "bg-neutral-100 text-neutral-800"}`}>
                  {m.text}
                  {m.links && <div className="mt-2 flex flex-wrap gap-1.5">{m.links.map((l) => <Link key={l.href} href={l.href} onClick={() => setOpen(false)} className="rounded-full bg-white px-2.5 py-1 text-xs font-medium text-primary ring-1 ring-border hover:bg-neutral-50">{l.label}</Link>)}</div>}
                  {m.copy?.map((c) => (
                    <div key={c.label} className="mt-2 rounded-xl bg-white p-2 ring-1 ring-border">
                      <div className="mb-1 flex items-center justify-between text-xs font-semibold text-neutral-500">{c.label}
                        <button onClick={() => { navigator.clipboard?.writeText(c.text); setCopied(c.label + i); setTimeout(() => setCopied(""), 1500); }} className="inline-flex items-center gap-1 text-primary">{copied === c.label + i ? <><Check className="h-3 w-3" />Copied</> : <><Copy className="h-3 w-3" />Copy</>}</button>
                      </div>
                      <p className="text-xs text-neutral-700">{c.text}</p>
                    </div>
                  ))}
                </div>
              </div>
            ))}
            {busy && <Loader2 className="h-4 w-4 animate-spin text-neutral-400" />}
            <div ref={end} />
          </div>
          <form onSubmit={(e) => { e.preventDefault(); send(q); }} className="flex gap-2 border-t border-border p-3">
            <input value={q} onChange={(e) => setQ(e.target.value)} maxLength={300} placeholder="e.g. compare Slack and HubSpot" aria-label="Ask the assistant" className="min-w-0 flex-1 rounded-xl border border-border px-3 py-2 text-sm outline-none focus:border-primary" />
            <button disabled={busy || !q.trim()} aria-label="Send" className="grid h-9 w-9 place-items-center rounded-xl bg-black text-white disabled:opacity-40"><Send className="h-4 w-4" /></button>
          </form>
        </div>
      )}
      <button onClick={() => setOpen((o) => !o)} className="inline-flex items-center gap-2 rounded-full bg-black p-3 text-sm font-semibold text-white shadow-lg sm:px-4 hover:bg-neutral-800"><Sparkles className="h-4 w-4" /><span className="hidden sm:inline">{open ? "Close" : "Assistant"}</span><span className="sr-only sm:hidden">Assistant</span></button>
    </div>
  );
}
