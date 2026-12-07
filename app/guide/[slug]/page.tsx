import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, Bot, ExternalLink } from "lucide-react";
import { getGuide } from "@/lib/store";
import Logo from "@/components/Logo";
import CopyLink from "@/components/CopyLink";
import StepPlayer from "@/components/StepPlayer";
import AgentRun from "@/components/AgentRun";
import Tabs from "@/components/Tabs";
import HandToAgent from "@/components/HandToAgent";
import { connectInfo } from "@/lib/agentdoc";
import { D, DifficultyBadge, EvidenceTag, reviewColor, reviewLabel } from "@/components/ui";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const g = await getGuide((await params).slug.toLowerCase());
  if (!g) return { title: "Guide not found" };
  const name = g.app.replace(/ \(.*\)/, "");
  const title = g.meta.origin === "generated" ? `${name}: OAuth app quick scan` : `${name} OAuth app: ${D[g.difficulty].label}, ${g.quick.setup} setup, review ${g.quick.review.toLowerCase()}`;
  return { title, description: g.headline, openGraph: { title, description: g.headline, type: "article" }, twitter: { card: "summary_large_image", title, description: g.headline } };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  await connection();
  const slug = (await params).slug;
  if (slug !== slug.toLowerCase()) redirect(`/guide/${slug.toLowerCase()}`);
  const g = await getGuide(slug);
  if (!g) notFound();
  const name = g.app.replace(/ \(.*\)/, "");
  const testedN = g.steps.filter((x) => x.verified === "tested").length;
  // Put each blocker on the step it affects (matched by shared words; review-type blockers go to the last step, the rest to step 1).
  const words = (t: string) => new Set(t.toLowerCase().match(/[a-z]{5,}/g) || []);
  const notes: Record<number, { title: string; text: string }[]> = {};
  const blockerStep: number[] = [];
  for (const b of g.blockers) {
    const bw = words(`${b.title} ${b.whatToDo}`);
    let best = -1, score = 0;
    g.steps.forEach((st, k) => { const sc = [...words(`${st.title} ${st.caption} ${st.detail}`)].filter((w) => bw.has(w)).length; if (sc > score) { score = sc; best = k; } });
    if (best < 0 || score < 2) best = /(review|verif|approv|video|submit|audit|assess|publish|production|testing|launch|live|limit)/i.test(`${b.title} ${b.detail}`) ? g.steps.length - 1 : 0;
    (notes[best] ||= []).push({ title: b.title, text: b.whatToDo });
    blockerStep.push(best);
  }

  const composioChip = g.composio && (
    <a href={g.composio.source} target="_blank" rel="noreferrer" title={g.composio.status === "own" ? `Composio has no managed ${name} app, so you register your own.` : "Start without registering; register your own for branding, extra scopes or your own rate limits."}
      className={`rounded-full px-3 py-1.5 text-sm font-semibold ${g.composio.status === "own" ? "bg-amber-50 text-amber-800 ring-1 ring-amber-200" : "bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200"}`}>
      {g.composio.status === "own" ? "Bring your own app" : g.composio.status === "both" ? "Composio managed (some)" : "Composio managed available"}
    </a>
  );

  const before = (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="What you need first">
        <ul className="space-y-2 text-sm text-neutral-700">{g.requirements.slice(0, 6).map((r, i) => <li key={i} className="flex items-start justify-between gap-3"><span>{r.text}</span><EvidenceTag e={r.evidence} source={r.source} /></li>)}</ul>
      </Panel>
      <Panel title="What could block you" tone="amber">
        {g.blockers.length ? (
          <ul className="space-y-3 text-sm">{g.blockers.map((b, k) => (
            <li key={k}><p className="font-semibold text-neutral-900">{b.title} <a href={`#step-${blockerStep[k] + 1}`} className="ml-1 inline-flex min-h-8 items-center px-1 text-xs font-medium text-primary hover:underline">step {blockerStep[k] + 1} →</a></p><p className="mt-0.5 text-neutral-700">{b.whatToDo}</p></li>
          ))}</ul>
        ) : <p className="text-sm text-neutral-600">Nothing found that blocks setup.</p>}
        {g.ifBlocked && <p className="mt-4 border-t border-amber-200 pt-3 text-sm text-neutral-700"><span className="font-semibold">If you get stuck:</span> {g.ifBlocked}</p>}
      </Panel>
      {g.variants && g.variants.length > 0 && (
        <div className="lg:col-span-2">
          <Panel title={`Which ${name} app? The review depends on the scopes`}>
            <div className="divide-y divide-border">
              {g.variants.map((v, i) => {
                const t = { open: ["No review", "bg-emerald-50 text-emerald-700 ring-emerald-200"], sensitive: ["Review", "bg-amber-50 text-amber-700 ring-amber-200"], restricted: ["Review + security audit", "bg-red-50 text-red-700 ring-red-200"], unknown: ["Check in console", "bg-neutral-100 text-neutral-600 ring-neutral-200"] }[v.tier];
                return (
                  <div key={i} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                    <span className="w-36 shrink-0 font-semibold">{v.slug ? <Link href={`/guide/${v.slug}`} className="text-primary hover:underline">{v.name} →</Link> : v.name}</span>
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${t[1]}`}>{t[0]}</span>
                    <span className="min-w-0 flex-1 text-neutral-600">{v.note}</span>
                  </div>
                );
              })}
            </div>
          </Panel>
        </div>
      )}
    </div>
  );

  const who = (
    <div className="space-y-4">
      <HandToAgent app={name} slug={g.slug} />
      <div className="grid gap-4 sm:grid-cols-2">
        <Panel title="An agent can do" tone="violet"><ul className="list-disc space-y-1 pl-4 text-sm text-neutral-700">{g.agentCan.slice(0, 4).map((x, i) => <li key={i}>{x}</li>)}</ul></Panel>
        <Panel title="You take over"><ul className="list-disc space-y-1 pl-4 text-sm text-neutral-700">{g.youMust.slice(0, 4).map((x, i) => <li key={i}>{x}</li>)}</ul></Panel>
      </div>
      <AgentRun app={name} steps={g.steps} blocked={g.ifBlocked} />
    </div>
  );

  const sources = (
    <div className="space-y-4">
      <Panel title="What was checked">
        <div className="flex flex-wrap gap-3 text-sm">
          {(["tested", "sourced", "unverified"] as const).map((e) => { const n = g.steps.filter((x) => (x.verified ?? "unverified") === e).length; return n ? <span key={e} className="inline-flex items-center gap-1.5"><EvidenceTag e={e} /> {n} step{n > 1 ? "s" : ""}</span> : null; })}
        </div>
        <p className="mt-3 text-sm text-neutral-700">
          {g.meta.trace
            ? <>{g.meta.model === "template" ? "Built from the standard OAuth setup because the provider's docs could not be read." : g.meta.model === "keyless extractor" ? "Built live by the agent from the provider's own pages (keyword quick scan, no AI model)." : "Built live by the research agent."} Nothing here was run on a real account.</>
            : <>{testedN > 0 ? `${testedN} of ${g.steps.length} steps were clicked through on a real account.` : "No step was run on a real account."} The rest come from the provider&apos;s pages or are marked Unverified.{g.meta.verifiedAt ? ` Checked ${g.meta.verifiedAt}.` : ""} <Link href="/verification" className="inline-flex min-h-8 items-center font-medium text-primary underline">How we tested</Link></>}
        </p>
        {g.uncertain.length > 0 && <><p className="mt-4 text-xs font-semibold uppercase tracking-wide text-neutral-500">Still uncertain</p><ul className="mt-1.5 list-disc space-y-1 pl-4 text-sm text-neutral-700">{g.uncertain.slice(0, 5).map((u, i) => <li key={i}>{u}</li>)}</ul></>}
      </Panel>
      {g.sources.length > 0 && (
        <Panel title="Sources">
          <ul className="space-y-0.5 break-words text-sm">{g.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex min-h-8 items-center gap-1 py-1 text-primary underline underline-offset-2">{s.title}<ExternalLink className="h-3 w-3" /></a></li>)}</ul>
        </Panel>
      )}
    </div>
  );

  return (
    <main className="mx-auto w-full min-w-0 max-w-5xl px-6 py-8">
      <div className="mb-5 flex items-center justify-between"><Link href="/" className="no-print -ml-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-neutral-500 hover:bg-neutral-100 hover:text-foreground"><ArrowLeft className="h-4 w-4" />All apps</Link><div className="flex items-center gap-2"><a href="#who" className="no-print inline-flex min-h-10 items-center gap-1.5 rounded-full border border-violet-200 bg-violet-50 px-3.5 text-sm font-semibold text-violet-800 hover:bg-violet-100"><Bot className="h-4 w-4" /><span className="hidden sm:inline">Let your agent do it</span><span className="sm:hidden">Agent</span></a><CopyLink /></div></div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <Logo src={g.logo} name={g.app} size={44} />
          <h1 className="font-display text-3xl font-semibold tracking-tight">{name}</h1>
          <span title={g.difficultyWhy}><DifficultyBadge d={g.difficulty} big /></span>
          {testedN > 0 && <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200"><BadgeCheck className="h-4 w-4" />{testedN} of {g.steps.length} steps tested</span>}
          {composioChip}
        </div>
        <p className="mt-3 text-lg leading-snug text-neutral-800">{g.headline}</p>
        {g.meta.model === "template" && <p className="mt-1 text-xs text-neutral-500">Standard setup: {name}&apos;s docs could not be read, so these are the usual steps and typical times.</p>}
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Big k="Your setup time" v={g.quick.setup} />
          <Big k="Approval wait" v={g.quick.wait} />
          <Big k="Provider review" v={reviewLabel(g.quick.review)} cls={reviewColor(g.quick.review)} />
        </div>
      </section>

      <Tabs tabs={[
        { id: "steps", label: `Steps (${g.steps.length + 1})`, content: <StepPlayer steps={g.steps} notes={notes} app={name} slug={g.slug} mock={g.meta.origin !== "generated"} connect={{ info: connectInfo(g), logo: g.logo, review: g.quick.review === "Required" }} /> },
        { id: "before", label: "Before you start", badge: g.blockers.length ? `${g.blockers.length} blocker${g.blockers.length > 1 ? "s" : ""}` : undefined, content: before },
        { id: "who", label: "Agent vs you", content: who },
        { id: "sources", label: "Sources", content: sources },
      ]} />
    </main>
  );
}

const Panel = ({ title, tone, children }: { title: string; tone?: "amber" | "violet"; children: React.ReactNode }) => (
  <div className={`rounded-xl border p-4 ${tone === "amber" ? "border-amber-200 bg-amber-50/50" : tone === "violet" ? "border-violet-200 bg-violet-50/40" : "border-border bg-card"}`}>
    <p className={`mb-2.5 text-sm font-semibold ${tone === "amber" ? "text-amber-900" : tone === "violet" ? "text-violet-800" : ""}`}>{title}</p>
    {children}
  </div>
);
const Big = ({ k, v, cls = "" }: { k: string; v: string; cls?: string }) => (
  <div className="flex min-w-0 items-baseline justify-between gap-3 rounded-xl bg-neutral-50 px-3.5 py-3 sm:block">
    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{k}</p>
    <p className={`sm:mt-0.5 text-right text-base font-semibold sm:text-left sm:text-lg ${cls}`}>{v}</p>
  </div>
);
