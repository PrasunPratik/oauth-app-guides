import { Bot, Clock, ExternalLink, Hourglass } from "lucide-react";
import { WhoIcon } from "@/components/ui";
import type { GuideT } from "@/lib/schema";

type Step = GuideT["steps"][number];
const instant = (w?: string) => !w || /^(instant|-|none)$/i.test(w.trim());

export default function StepList({ steps }: { steps: Step[] }) {
  return (
    <ol className="relative">
      {steps.map((s, i) => (
        <li key={i} className="relative min-w-0 pb-2 pl-12">
          {i < steps.length - 1 && <span className="absolute left-[15px] top-9 h-[calc(100%-2.25rem)] w-px bg-border" />}
          <span className="absolute left-0 top-1 grid h-8 w-8 place-items-center rounded-full bg-black font-display text-sm font-semibold text-white">{i + 1}</span>

          <div className="pb-3 pt-1">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
              <h3 className="font-display text-lg font-semibold leading-tight">{s.caption || s.title}</h3>
              <WhoIcon who={s.who} />
              {s.agentTime && <Chip tone="measured" title="Measured: how long the click-through took when automated"><Bot className="h-3 w-3" />Measured {s.agentTime}</Chip>}
              {s.activeTime && <Chip title="Typical time for a person"><Clock className="h-3 w-3" />{s.activeTime}</Chip>}
            </div>

            <p className="mt-1.5 break-words text-sm leading-relaxed text-neutral-600">{s.detail}</p>
            {s.url && (
              <a href={s.url} target="_blank" rel="noreferrer" className="no-print mt-2 inline-flex items-center gap-1.5 rounded-lg bg-primary/10 px-3 py-1.5 text-sm font-semibold text-primary hover:bg-primary/15">
                Open this page<ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}

            {s.image && (
              <figure className="mt-3 max-w-[560px] overflow-hidden rounded-xl border border-border bg-neutral-50 shadow-sm">
                <div className="flex items-center gap-1.5 border-b border-border bg-white px-3 py-2">
                  <span className="h-2.5 w-2.5 rounded-full bg-neutral-200" /><span className="h-2.5 w-2.5 rounded-full bg-neutral-200" /><span className="h-2.5 w-2.5 rounded-full bg-neutral-200" />
                </div>
                <div className="overflow-x-auto">
                  <div className="relative min-w-[640px]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={s.image} alt={`${s.caption || s.title}: screenshot with the click target highlighted`} className="block w-full" loading="lazy" />
                    {s.hotspot && (
                      <span className="hotspot absolute rounded-md border-2 border-primary bg-primary/10" aria-hidden
                        style={{ left: `${s.hotspot.x}%`, top: `${s.hotspot.y}%`, width: `${s.hotspot.w}%`, height: `${s.hotspot.h}%` }}>
                        <span className="absolute -top-7 left-0 whitespace-nowrap rounded-md bg-primary px-2 py-1 text-xs font-semibold text-white">{s.hotspotLabel || "Click here"}</span>
                      </span>
                    )}
                  </div>
                </div>
              </figure>
            )}
          </div>

          {!instant(s.waitAfter) && (
            <div className="-ml-12 mb-3 flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 py-2 pl-12 pr-4 text-sm font-medium text-amber-800">
              <Hourglass className="h-4 w-4" />Then wait: {s.waitAfter}
            </div>
          )}
        </li>
      ))}
    </ol>
  );
}

const Chip = ({ children, tone, title }: { children: React.ReactNode; tone?: "measured"; title?: string }) => (
  <span title={title} className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${tone === "measured" ? "bg-emerald-100 text-emerald-800" : "bg-neutral-100 text-neutral-700"}`}>{children}</span>
);
