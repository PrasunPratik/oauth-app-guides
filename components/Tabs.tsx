"use client";
import { useEffect, useState } from "react";

// Guide sections as tabs, so the page stays short. A #step-N link (from a blocker) opens the Steps tab.
export default function Tabs({ tabs }: { tabs: { id: string; label: string; badge?: string; content: React.ReactNode }[] }) {
  const [on, setOn] = useState(0);
  useEffect(() => {
    const read = () => {
      const h = location.hash.slice(1);
      if (h.startsWith("step-")) return setOn(0);
      const k = tabs.findIndex((t) => t.id === h);
      if (k >= 0) setOn(k);
    };
    read();
    window.addEventListener("hashchange", read);
    return () => window.removeEventListener("hashchange", read);
  }, [tabs.map((t) => t.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const pick = (k: number) => { setOn(k); history.replaceState(null, "", k === 0 ? location.pathname : `#${tabs[k].id}`); };
  return (
    <div className="mt-8">
      <div role="tablist" aria-label="Guide sections" className="no-print no-scrollbar -mx-6 flex gap-1 overflow-x-auto border-b border-border px-6 [mask-image:linear-gradient(to_right,black_82%,transparent)] sm:mx-0 sm:px-0 sm:[mask-image:none]">
        {tabs.map((t, k) => (
          <button key={t.id} role="tab" aria-selected={on === k} onClick={() => pick(k)}
            className={`-mb-px shrink-0 border-b-2 px-3.5 py-2.5 text-sm font-medium transition ${on === k ? "border-neutral-950 text-foreground" : "border-transparent text-neutral-500 hover:text-foreground"}`}>
            {t.label}{t.badge && <span className="ml-1.5 rounded-full bg-amber-100 px-1.5 py-0.5 text-[11px] font-semibold text-amber-800">{t.badge}</span>}
          </button>
        ))}
      </div>
      {tabs.map((t, k) => <div key={t.id} role="tabpanel" hidden={on !== k} className="pt-6">{t.content}</div>)}
    </div>
  );
}
