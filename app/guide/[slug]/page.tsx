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
  // Put each blocker on the step it affects (matched by shared words; review-type blockers go to the last step, the rest to step 1).
  const words = (t: string) => new Set(t.toLowerCase().match(/[a-z]{5,}/g) || []);
  const notes: Record<number, { title: string; text: string }[]> = {};
  for (const b of g.blockers) {
    const bw = words(`${b.title} ${b.whatToDo}`);
    let best = -1, score = 0;
    g.steps.forEach((st, k) => { const sc = [...words(`${st.title} ${st.caption} ${st.detail}`)].filter((w) => bw.has(w)).length; if (sc > score) { score = sc; best = k; } });
    if (best < 0 || score < 2) best = /(review|verif|approv|video|submit|audit|assess)/i.test(`${b.title} ${b.detail}`) ? g.steps.length - 1 : 0;
    (notes[best] ||= []).push({ title: b.title, text: b.whatToDo });
  }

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
      </div>
      <StepPlayer steps={g.steps} notes={notes} />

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


      {g.composio && (
        <p className="mt-8 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-xl border border-border bg-card px-4 py-3 text-sm text-neutral-700">
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${g.composio.status === "own" ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{g.composio.status === "own" ? "Bring your own app" : g.composio.status === "both" ? "Composio managed app for some auth" : "Composio managed app available"}</span>
          {g.composio.status === "own" ? `Composio has no managed ${name} app, so you register your own.` : `Start without registering. Register your own for your branding, extra scopes or your own rate limits.`}
          <a href={g.composio.source} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-xs font-medium text-primary underline">Source<ExternalLink className="h-3 w-3" /></a>
        </p>
      )}

      <section className="mt-8 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-violet-200 bg-violet-50/50 p-4"><p className="text-sm font-semibold text-violet-800">An agent can</p><ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-neutral-700">{g.agentCan.slice(0, 3).map((x, i) => <li key={i}>{x}</li>)}</ul></div>
        <div className="rounded-xl border border-border bg-neutral-50 p-4"><p className="text-sm font-semibold">You must</p><ul className="mt-2 list-disc space-y-1 pl-4 text-sm text-neutral-700">{g.youMust.slice(0, 3).map((x, i) => <li key={i}>{x}</li>)}</ul></div>
      </section>

      <div className="mt-8 space-y-3">
        <Fold title="Ready to paste">
          <div className="grid gap-3 sm:grid-cols-2">
            <CopyField label="Redirect URI if you connect through Composio" value="https://backend.composio.dev/api/v3/toolkits/auth/callback" />
            {g.needsApproval && (
              <CopyField multiline label="Scope justification (review form)" value={`${"<Your app>"} lets users connect their ${name} account so an AI agent can act for them. We request only the scopes listed below, and only to: <one sentence per scope on what the user sees or gets>. We do not store data beyond what the feature needs, and users can disconnect at any time. Privacy policy: <URL>.`} />
            )}
          </div>
          {g.needsApproval && (
            <div className="mt-3"><CopyField multiline label="Demo video outline (about 2 minutes)" value={`1. Show your app and the user clicking Connect ${name}.\n2. Show the ${name} consent screen with your app name and every requested scope visible.\n3. Approve, and show where the data or action appears in your app.\n4. For each scope, show the feature that uses it.\n5. Show how a user disconnects and revokes access.`} /></div>
          )}
          <p className="mt-2 text-xs text-neutral-500">Drafts, edit before use. The redirect URI is from Composio&apos;s <a className="underline" href="https://docs.composio.dev/docs/authentication/white-labeling-authentication" target="_blank" rel="noreferrer">docs</a> and must match exactly.</p>
        </Fold>

        <Fold title="Requirements, sources and open questions">
          <div className="space-y-5 text-sm">
            <Block title="Requirements">
              {g.requirements.map((r, i) => <li key={i} className="flex items-start justify-between gap-4"><span>{r.text}</span><EvidenceTag e={r.evidence} source={r.source} /></li>)}
            </Block>
            {g.ifBlocked && <Block title="If you get blocked"><li>{g.ifBlocked}</li></Block>}
            <Block title="Worth checking">{g.uncertain.map((u, i) => <li key={i}>{u}</li>)}</Block>
            <Block title="Sources">{g.sources.map((s) => <li key={s.url}><a href={s.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 underline underline-offset-2">{s.title}<ExternalLink className="h-3 w-3" /></a></li>)}</Block>
          </div>
        </Fold>

        <Fold title="How this guide was made">
          {g.meta.trace ? (
            <>
              <p className="text-sm leading-relaxed text-neutral-700">
                {g.meta.model === "keyless extractor" ? "Quick scan, no AI model: it searched, opened the provider's own pages and kept sentences that matched OAuth keywords. A first pass that can miss rules. " : "A research agent built this live. "}
                {g.meta.trace.searches.length} searches, {g.meta.trace.read.length} pages read. Nothing here was tested on a real account.
                {g.meta.trace.downgraded > 0 && <> {g.meta.trace.downgraded} claim(s) downgraded to Unverified.</>}
              </p>
              <ul className="mt-2 space-y-1 break-words text-sm text-neutral-600">
                {g.meta.trace.read.map((r, i) => <li key={`r${i}`}>Read: <a href={r.url} target="_blank" rel="noreferrer" className="text-primary underline">{r.title || r.url}</a></li>)}
              </ul>
            </>
          ) : (
            <p className="text-sm leading-relaxed text-neutral-700">
              {testedN > 0 ? <><b>{testedN} of {g.steps.length}</b> steps were clicked through in a real browser on a real account. </> : <>No step here was run on a real account. </>}
              The rest come from the provider&apos;s own pages (Sourced) or could not be confirmed (Unverified).{g.meta.verifiedAt ? <> Checked {g.meta.verifiedAt}.</> : null}{" "}
              <Link href="/verification" className="font-medium text-primary underline">How we tested</Link>
              {g.meta.testNote && <span className="mt-2 block text-xs text-muted">{g.meta.testNote}</span>}
            </p>
          )}
        </Fold>
      </div>
    </main>
  );
}

const Fold = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <details className="group rounded-xl border border-border bg-card">
    <summary className="flex cursor-pointer list-none items-center justify-between p-4 text-sm font-semibold">{title}<ChevronDown className="h-4 w-4 text-neutral-400 transition group-open:rotate-180" /></summary>
    <div className="border-t border-border p-4">{children}</div>
  </details>
);
const Big = ({ k, v, cls = "" }: { k: string; v: string; cls?: string }) => (
  <div className="flex min-w-0 items-baseline justify-between gap-3 rounded-xl bg-neutral-50 px-3.5 py-3 sm:block">
    <p className="text-xs font-medium uppercase tracking-wide text-neutral-500">{k}</p>
    <p className={`sm:mt-0.5 text-right text-base font-semibold sm:text-left sm:text-lg ${cls}`}>{v}</p>
  </div>
);
const Block = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <div><p className="mb-2 text-xs font-semibold uppercase tracking-wide text-muted">{title}</p><ul className="space-y-2 text-neutral-700">{children}</ul></div>
);
