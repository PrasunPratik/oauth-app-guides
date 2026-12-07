import type { GuideT } from "@/lib/schema";
type Step = GuideT["steps"][number];

// Schematic wireframe for steps that have no real screenshot. Grey bars only: it shows WHERE the action happens,
// never invents provider text, data or branding. It is labelled as a mockup.
const bar = (w: string, h = "h-2.5") => <span className={`block ${h} ${w} rounded bg-neutral-200`} />;

export default function MockShot({ step, app }: { step: Step; app: string }) {
  const t = `${step.title} ${step.caption} ${step.detail}`.toLowerCase();
  const kind = /(secret|key|token|credential)/.test(t) ? "secret" : /(scope|permission)/.test(t) ? "scopes" : /(redirect|callback|homepage|name|url|domain|website)/.test(t) ? "form" : /(review|verif|submit|approval|publish|video)/.test(t) ? "submit" : "menu";
  const host = (() => { try { const h = new URL(step.url || "").host; if (/(^|\.)google\.com$/.test(h) && !/google/i.test(app)) throw 0; return h; } catch { return `${app.toLowerCase().replace(/\s+/g, "")} developer console`; } })();
  const target = <span className="relative inline-flex"><span className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-white">{short(step.caption || step.title)}</span><span className="pointer-events-none absolute -inset-1.5 rounded-lg border-2 border-red-500" /><span className="absolute -top-7 left-0 whitespace-nowrap rounded-md bg-red-500 px-2 py-0.5 text-[11px] font-semibold text-white">Click here</span></span>;
  return (
    <figure className="mt-4 overflow-hidden rounded-xl border border-dashed border-neutral-300 bg-neutral-50">
      <div className="flex items-center gap-2 border-b border-border bg-white px-3 py-2">
        <span className="h-2.5 w-2.5 rounded-full bg-neutral-200" /><span className="h-2.5 w-2.5 rounded-full bg-neutral-200" /><span className="h-2.5 w-2.5 rounded-full bg-neutral-200" />
        <span className="ml-2 min-w-0 flex-1 truncate rounded bg-neutral-100 px-2 py-0.5 text-[11px] text-neutral-500">{host}</span>
        <span className="shrink-0 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800">Example layout</span>
      </div>
      <div className="flex min-h-[220px] gap-4 p-4">
        <div className="hidden w-32 shrink-0 space-y-3 border-r border-border pr-3 sm:block">{bar("w-20")}{bar("w-24")}{bar("w-16")}{bar("w-24")}{bar("w-12")}</div>
        <div className="min-w-0 flex-1 space-y-3 pt-8">
          {kind === "menu" && <div className="space-y-3">{bar("w-1/3", "h-4")}{bar("w-2/3")}<div className="pt-4">{target}</div></div>}
          {kind === "form" && <div className="space-y-3">{bar("w-1/4", "h-3")}<span className="block h-8 rounded-md border border-neutral-300 bg-white" />{bar("w-1/4", "h-3")}<span className="block h-8 rounded-md border-2 border-red-400 bg-white" /><div className="pt-3">{target}</div></div>}
          {kind === "scopes" && <div className="space-y-2.5">{[0, 1, 2].map((i) => <div key={i} className="flex items-center gap-2"><span className={`h-4 w-4 rounded border ${i === 1 ? "border-red-500 bg-primary/20" : "border-neutral-300 bg-white"}`} />{bar(i === 1 ? "w-1/2" : "w-2/5")}</div>)}<div className="pt-3">{target}</div></div>}
          {kind === "secret" && <div className="space-y-3">{bar("w-1/4", "h-3")}<span className="flex h-8 items-center rounded-md border border-neutral-300 bg-white px-3 text-sm tracking-widest text-neutral-400">••••••••••••</span><div className="pt-3">{target}</div></div>}
          {kind === "submit" && <div className="space-y-3">{bar("w-1/3", "h-4")}{bar("w-full")}{bar("w-5/6")}<span className="block h-14 rounded-md border border-neutral-300 bg-white" /><div className="pt-3">{target}</div></div>}
        </div>
      </div>
    </figure>
  );
}

// Fit the mock button label at a word boundary, never mid-word.
function short(t: string) { if (t.length <= 28) return t; const c = t.slice(0, 27); return c.slice(0, c.lastIndexOf(" ") > 12 ? c.lastIndexOf(" ") : 27).replace(/[\s,>:-]+$/, "") + "…"; }
