import { EvidenceT, GuideT } from "@/lib/schema";
import { Bot, User, Users } from "lucide-react";

export const D = {
  easy: { label: "Easy", level: 1, bar: "bg-emerald-500", soft: "bg-emerald-50", text: "text-emerald-700", border: "border-l-emerald-500", ring: "ring-emerald-200" },
  medium: { label: "Medium", level: 2, bar: "bg-amber-500", soft: "bg-amber-50", text: "text-amber-700", border: "border-l-amber-500", ring: "ring-amber-200" },
  hard: { label: "Hard", level: 3, bar: "bg-red-500", soft: "bg-red-50", text: "text-red-700", border: "border-l-red-500", ring: "ring-red-200" },
} as const;

export function DifficultyBadge({ d, big }: { d: GuideT["difficulty"]; big?: boolean }) {
  const x = D[d];
  return (
    <span className={`inline-flex items-center gap-2 rounded-full ${x.soft} ${x.text} font-semibold ${big ? "px-3.5 py-1.5 text-sm" : "px-2.5 py-1 text-xs"}`}>
      <Meter d={d} />
      {x.label}
    </span>
  );
}

export function Meter({ d }: { d: GuideT["difficulty"] }) {
  const x = D[d];
  return (
    <span className="flex gap-0.5" aria-hidden>
      {[1, 2, 3].map((i) => (
        <span key={i} className={`h-3 w-1.5 rounded-sm ${i <= x.level ? x.bar : "bg-black/10"}`} />
      ))}
    </span>
  );
}

const ev: Record<EvidenceT, { label: string; cls: string }> = {
  tested: { label: "Tested", cls: "bg-emerald-100 text-emerald-700" },
  sourced: { label: "Sourced", cls: "bg-sky-100 text-sky-700" },
  unverified: { label: "Unverified", cls: "bg-neutral-100 text-neutral-500" },
};
export function EvidenceTag({ e, source }: { e: EvidenceT; source?: string }) {
  const t = <span className={`inline-flex shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ${ev[e].cls}`}>{ev[e].label}</span>;
  return source ? <a href={source} target="_blank" rel="noreferrer" title={source} className="-my-1.5 inline-flex min-h-8 items-center hover:opacity-70">{t}</a> : t;
}

export function WhoIcon({ who }: { who: "agent" | "you" | "either" }) {
  const m = { agent: [Bot, "Agent", "bg-violet-100 text-violet-700"], you: [User, "You", "bg-neutral-900 text-white"], either: [Users, "Either", "bg-neutral-100 text-neutral-600"] } as const;
  const [Icon, label, cls] = m[who];
  return <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${cls}`}><Icon className="h-3 w-3" />{label}</span>;
}

/** "Unknown" only appears on quick scans: say what happened, not a bare Unknown. */
export const reviewLabel = (r: "None" | "Optional" | "Required" | "Unknown") => (r === "Unknown" ? "None found" : r);
export function reviewColor(r: "None" | "Optional" | "Required" | "Unknown") {
  return r === "Unknown" ? "text-neutral-500" : r === "None" ? "text-emerald-600" : r === "Optional" ? "text-amber-600" : "text-red-600";
}
