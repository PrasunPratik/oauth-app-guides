import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { connection } from "next/server";
import Link from "next/link";
import { ArrowLeft, BadgeCheck, AlertTriangle, ChevronDown, ExternalLink } from "lucide-react";
import { getGuide } from "@/lib/store";
import Logo from "@/components/Logo";
import CopyLink from "@/components/CopyLink";
import CopyField from "@/components/CopyField";
import StepPlayer from "@/components/StepPlayer";
import { D, DifficultyBadge, EvidenceTag, WhoIcon, reviewColor } from "@/components/ui";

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
  const count = (w: string) => g.steps.filter((x) => x.who === w).length;
  const d = D[g.difficulty];

  return (
    <main className="mx-auto w-full min-w-0 max-w-5xl px-6 py-8">
      <div className="mb-5 flex items-center justify-between"><Link href="/" className="no-print inline-flex items-center gap-1.5 text-sm text-neutral-500 hover:text-foreground"><ArrowLeft className="h-4 w-4" />All apps</Link><CopyLink /></div>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <Logo src={g.logo} name={g.app} size={44} />
          <h1 className="font-display text-3xl font-semibold tracking-tight">{g.app.replace(/ \(.*\)/, "")}</h1>
          <DifficultyBadge d={g.difficulty} big />
          {testedN > 0 && <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200"><BadgeCheck className="h-4 w-4" />{testedN === g.steps.length ? "All steps tested" : `${testedN} of ${g.steps.length} steps tested`}</span>}
        </div>
        <p className="mt-3 text-base leading-snug text-neutral-700">{g.headline}</p>
        <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-3">
          <Big k="Setup" v={g.quick.setup} />
          <Big k="Wait" v={g.quick.wait} />
          <Big k="Review" v={g.quick.review} cls={reviewColor(g.quick.review)} />
        </div>
      </section>

      <h2 className="mb-5 mt-10 text-xs font-semibold uppercase tracking-[0.2em] text-primary">Step by step</h2>
      <div className="mb-6 flex flex-wrap items-center gap-2 text-sm">
        {count("agent") > 0 && <span className="rounded-full bg-violet-100 px-3 py-1 font-medium text-violet-800">Agent can do {count("agent")}</span>}
        <span className="rounded-full bg-neutral-900 px-3 py-1 font-medium text-white">You do {count("you")}</span>
        {count("either") > 0 && <span className="rounded-full bg-neutral-100 px-3 py-1 font-medium text-neutral-700">Either {count("either")}</span>}
        <span className="text-neutral-500">Measured = automated click-through. Person time = typical.</span>
      </div>
      <StepPlayer steps={g.steps} />

      {g.variants && g.variants.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">Which {g.app} app?</h2>
          <p className="mb-3 text-sm text-neutral-600">The setup above is the same. The review you face depends on the scopes each product needs.</p>
          <div className="overflow-hidden rounded-xl border border-border bg-card">
            {g.variants.map((v, i) => {
              const t = { open: ["No review", "bg-emerald-50 text-emerald-700 ring-emerald-200"], sensitive: ["Review", "bg-amber-50 text-amber-700 ring-amber-200"], restricted: ["Review + security audit", "bg-red-50 text-red-700 ring-red-200"], unknown: ["Check in console", "bg-neutral-100 text-neutral-600 ring-neutral-200"] }[v.tier];
              return (
                <div key={i} className="flex flex-col gap-1 border-b border-border p-4 last:border-b-0 sm:flex-row sm:items-start sm:gap-4">
                  <p className="w-32 shrink-0 font-semibold">{v.slug ? <Link href={`/guide/${v.slug}`} className="text-primary hover:underline">{v.name} →</Link> : v.name}</p>
                  <div className="min-w-0 flex-1">
                    <span className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${t[1]}`}>{t[0]}</span>
                    <p className="mt-1.5 break-words text-sm text-neutral-600">{v.note}</p>
                    <p className="mt-1 break-all text-xs text-neutral-400">{v.scopes}</p>
                  </div>
                  <EvidenceTag e={v.evidence} source={v.source} />
                </div>
              );
            })}
          </div>
        </section>
      )}


      {g.blockers.length > 0 && (
        <>
          <h2 className="mb-3 mt-10 text-sm font-semibold uppercase tracking-wide text-muted">Watch out</h2>
          <div className="space-y-2">
            {g.blockers.map((b, i) => (
              <div key={i} className="rounded-xl border border-amber-200 bg-amber-50/60 p-4">
                <p className="flex items-center gap-2.5 font-semibold"><AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />{b.title}</p>
                <p className="mt-1.5 pl-[26px] text-sm text-neutral-700">{b.whatToDo}</p>
              </div>
            ))}
          </div>
        </>
      )}

      {g.composio && (
        <section className="mt-10 rounded-2xl border border-border bg-card p-5">
          <h2 className="text-sm font-semibold">Do you need your own {name} OAuth app?</h2>
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">
            {g.composio.status === "own"
              ? <>Composio has <b>no managed OAuth app</b> for {name}, so you must register your own and bring its client ID and secret. Everything on this page applies to you.</>
              : <>Composio offers a <b>managed OAuth app</b> for {name}{g.composio.status === "both" ? " for some auth methods" : ""}, so you can start without registering one. Register your own when you want your name on the consent screen, scopes outside Composio&apos;s default set, or your own rate limits.</>}
          </p>
          <a href={g.composio.source} target="_blank" rel="noreferrer" className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-primary underline">Composio&apos;s managed OAuth apps list<ExternalLink className="h-3 w-3" /></a>
        </section>
      )}

      <section className="mt-10">
        <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-muted">Who does what</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4"><p className="text-sm font-semibold text-violet-800">An agent can</p><ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-neutral-700">{g.agentCan.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
          <div className="rounded-xl border border-border bg-neutral-50 p-4"><p className="text-sm font-semibold">You must</p><ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-neutral-700">{g.youMust.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
          <div className="rounded-xl border border-amber-200 bg-amber-50/60 p-4"><p className="text-sm font-semibold text-amber-800">If you get blocked</p><p className="mt-2 text-sm text-neutral-700">{g.ifBlocked}</p></div>
        </div>
      </section>

      <section className="mt-10">
        <h2 className="mb-1 text-sm font-semibold uppercase tracking-wide text-muted">Ready to paste</h2>
        <p className="mb-3 text-sm text-neutral-600">Drafts so you do not start from a blank form. Edit before you use them.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <CopyField label="Redirect URI if you connect through Composio" value="https://backend.composio.dev/api/v3/toolkits/auth/callback" />
          {g.needsApproval && (
            <CopyField multiline label="Scope justification (review form)" value={`${"<Your app>"} lets users connect their ${name} account so an AI agent can act for them. We request only the scopes listed below, and only to: <one sentence per scope on what the user sees or gets>. We do not store data beyond what the feature needs, and users can disconnect at any time. Privacy policy: <URL>.`} />
          )}
        </div>
        {g.needsApproval && (
          <div className="mt-3"><CopyField multiline label="Demo video outline (about 2 minutes)" value={`1. Show your app and the user clicking Connect ${name}.\n2. Show the ${name} consent screen with your app name and every requested scope visible.\n3. Approve, and show where the data or action appears in your app.\n4. For each scope, show the feature that uses it.\n5. Show how a user disconnects and revokes access.`} /></div>
        )}
        <p className="mt-2 text-xs text-neutral-500">The redirect URI is from Composio&apos;s docs (<a className="underline" href="https://docs.composio.dev/docs/authentication/white-labeling-authentication" target="_blank" rel="noreferrer">white-labeling</a>) and must match exactly. If you do not use Composio, register your own.</p>
      </section>

      <section className="mt-10 rounded-2xl border border-border bg-neutral-50 p-5">
        <h2 className="text-sm font-semibold">How this guide was made</h2>
        {g.meta.trace ? (
          <>
            <p className="mt-2 text-sm leading-relaxed text-neutral-700">
              {g.meta.model === "keyless extractor" ? "A quick-scan agent built this live without an AI model: it searched, opened the provider's own pages and kept only sentences that matched OAuth keywords. It can miss or misread rules, so treat it as a first pass: " : "A research agent built this live: "}<b>{g.meta.trace.searches.length}</b> searches, <b>{g.meta.trace.read.length}</b> pages read{g.meta.trace.fetchedPages ? <> (<b>{g.meta.trace.fetchedPages}</b> opened in full)</> : null}.
              {g.meta.trace.downgraded > 0 && <> {g.meta.trace.downgraded} claim(s) were downgraded to Unverified because their source was not actually retrieved.</>} Nothing here was tested on a real account.
            </p>
            <details className="mt-3 text-sm">
              <summary className="cursor-pointer font-medium text-primary">What the agent searched and read</summary>
              <ul className="mt-2 space-y-1 break-words text-neutral-600">
                {g.meta.trace.searches.map((q, i) => <li key={`q${i}`}>Searched: {q}</li>)}
                {g.meta.trace.read.map((r, i) => <li key={`r${i}`}>Read: <a href={r.url} target="_blank" rel="noreferrer" className="text-primary underline">{r.title || r.url}</a></li>)}
              </ul>
            </details>
          </>
        ) : (
          <p className="mt-2 text-sm leading-relaxed text-neutral-700">
            {testedN > 0 ? <><b>{testedN} of {g.steps.length}</b> steps were clicked through in a real browser on a real account. </> : <>No step here was run on a real account. </>}
            The rest come from the provider&apos;s own pages (Sourced) or could not be confirmed (Unverified).{g.meta.verifiedAt ? <> Checked {g.meta.verifiedAt}.</> : null}{" "}
            <Link href="/verification" className="font-medium text-primary underline">How we tested</Link>
          </p>
        )}
      </section>

      <details className="group mt-10 rounded-xl border border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-semibold">More details<ChevronDown className="h-4 w-4 text-neutral-400 transition group-open:rotate-180" /></summary>
        <div className="space-y-5 border-t border-border p-4 text-sm">
          <Block title="Requirements">
            {g.requirements.map((r, i) => <li key={i} className="flex items-start justify-between gap-4"><span>{r.text}</span><EvidenceTag e={r.evidence} source={r.source} /></li>)}
          </Block>
          <Block title="Worth checking">{g.uncertain.map((u, i) => <li key={i}>{u}</li>)}</Block>
          <Block title="Sources">{g.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">{s.title}<ExternalLink className="h-3 w-3" /></a></li>)}</Block>
          {g.meta.testNote && <p className="text-xs text-muted">{g.meta.testNote}</p>}
        </div>
      </details>
    </main>
  );
}

const Big = ({ k, v, cls = "" }: { k: string; v: string; cls?: string }) => (
  <div className="flex min-w-0 items-baseline justify-between gap-3 rounded-xl bg-neutral-50 px-3.5 py-3 sm:block">
    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{k}</p>
    <p className={`sm:mt-0.5 text-right text-base font-semibold sm:text-left sm:text-lg ${cls}`}>{v}</p>
  </div>
);
const Block = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{title}</p><ul className="space-y-2 text-neutral-700">{children}</ul></div>
);
