"use client";
import { useState } from "react";
import { Check, Copy } from "lucide-react";

async function copy(text: string) {
  try { await navigator.clipboard.writeText(text); return true; } catch {
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy"); ta.remove(); return ok;
  }
}

export default function CopyField({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  const [done, setDone] = useState(false);
  return (
    <div className="rounded-xl border border-border bg-white p-3">
      <div className="mb-1.5 flex items-center justify-between gap-2">
        <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{label}</p>
        <button onClick={async () => { if (await copy(value)) { setDone(true); setTimeout(() => setDone(false), 1800); } }}
          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-semibold text-primary hover:bg-primary/10">
          {done ? <><Check className="h-3.5 w-3.5" />Copied</> : <><Copy className="h-3.5 w-3.5" />Copy</>}
        </button>
      </div>
      {multiline ? <pre className="whitespace-pre-wrap break-words font-sans text-sm leading-relaxed text-neutral-700">{value}</pre> : <code className="block break-all text-sm text-neutral-800">{value}</code>}
    </div>
  );
}
