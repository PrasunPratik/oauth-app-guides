"use client";
import { useState } from "react";
import { Check, Link2 } from "lucide-react";

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // fallback for browsers that block the clipboard API
    const ta = document.createElement("textarea");
    ta.value = text; ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    const ok = document.execCommand("copy");
    ta.remove();
    return ok;
  }
}

export default function CopyLink() {
  const [state, setState] = useState<"idle" | "done" | "fail">("idle");
  return (
    <button
      onClick={async () => { setState((await copy(window.location.href)) ? "done" : "fail"); setTimeout(() => setState("idle"), 2000); }}
      className="no-print inline-flex items-center gap-1.5 rounded-full border border-border bg-white px-3.5 py-1.5 text-sm font-medium hover:border-neutral-400"
    >
      {state === "done" ? <><Check className="h-4 w-4 text-emerald-600" />Link copied</> : state === "fail" ? <>Copy from the address bar</> : <><Link2 className="h-4 w-4" />Copy link</>}
    </button>
  );
}
