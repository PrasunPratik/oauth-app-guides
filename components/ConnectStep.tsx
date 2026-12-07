"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink, Loader2, PartyPopper, Plug, ShieldCheck } from "lucide-react";

type Info = {
  title: string;
  composio: { redirectUri: string; steps: string[]; docs: string };
  ownCode: { redirectUri: string; env: string; steps: string[] };
  test: string;
};

// The last step of every guide: hand the new OAuth app to whatever runs the agent, then let a user approve.
// "Test the connection" is a simulated consent screen: no account, credential or token is used.
export default function ConnectStep({ app, logo, info, n, done, onDone, review }: { app: string; logo?: string; info: Info; n: number; done: boolean; onDone: () => void; review: boolean }) {
  const [mode, setMode] = useState<"composio" | "own">("composio");
  const [phase, setPhase] = useState<"idle" | "consent" | "exchanging" | "connected">(done ? "connected" : "idle");
  const allow = () => { setPhase("exchanging"); setTimeout(() => { setPhase("connected"); onDone(); }, 1100); };
  const steps = mode === "composio" ? info.composio.steps : info.ownCode.steps;
  const uri = mode === "composio" ? info.composio.redirectUri : info.ownCode.redirectUri;

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Step {n} of {n} · Final</span>
        <span className="inline-flex items-center gap-1 rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-medium text-violet-700"><Plug className="h-3 w-3" />Agent or you</span>
      </div>
      <h3 className="mt-2 text-xl font-semibold leading-tight tracking-tight">{info.title}</h3>
      <p className="mt-2 max-w-prose text-sm leading-relaxed text-neutral-600">Your OAuth app exists. Give its client ID and secret to whatever runs your agent, then let a user approve access on {app}&apos;s consent screen.</p>

      <div role="tablist" aria-label="Where your agent runs" className="mt-4 inline-flex rounded-lg bg-neutral-100 p-1 text-sm">
        {([["composio", "With Composio"], ["own", "Your own code"]] as const).map(([k, l]) => (
          <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`min-h-8 rounded-md px-3 font-medium ${mode === k ? "bg-white shadow-sm" : "text-neutral-600"}`}>{l}</button>
        ))}
      </div>

      <div className="mt-4">
        <p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Redirect URI to paste in the {app} OAuth app</p>
        <CopyField value={uri} />
      </div>
      <ol className="mt-4 space-y-2 text-sm text-neutral-700">
        {steps.map((s, i) => <li key={i} className="flex gap-2.5"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-neutral-100 text-[11px] font-semibold text-neutral-600">{i + 1}</span><span>{s}</span></li>)}
      </ol>
      {mode === "own" && <div className="mt-3"><p className="text-xs font-semibold uppercase tracking-wide text-neutral-500">Server-side environment variables</p><CopyField value={info.ownCode.env} multiline /></div>}
      {mode === "composio" && <a href={info.composio.docs} target="_blank" rel="noreferrer" className="mt-3 inline-flex min-h-8 items-center gap-1 text-sm font-medium text-primary hover:underline">Composio docs: custom auth configs<ExternalLink className="h-3.5 w-3.5" /></a>}

      {/* Simulated end of the flow */}
      <div className="mt-5 rounded-xl border border-border bg-neutral-50 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-sm font-semibold">Test the connection</p>
          <span className="rounded-full bg-violet-100 px-2 py-0.5 text-[11px] font-semibold text-violet-800" title="Simulated: no real account, credential or token is used">Demo</span>
        </div>
        {phase === "idle" && (
          <>
            <p className="mt-1 text-sm text-neutral-600">See what your user sees when your agent asks to connect {app}.</p>
            <button onClick={() => setPhase("consent")} className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-4 py-2 text-sm font-semibold text-white hover:bg-neutral-800"><Plug className="h-4 w-4" />Connect a test user</button>
          </>
        )}
        {(phase === "consent" || phase === "exchanging") && (
          <div className="mx-auto mt-3 max-w-sm rounded-2xl border border-border bg-white p-5 text-center shadow-sm">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {logo && <img src={logo} alt="" className="mx-auto h-10 w-10 object-contain" />}
            <p className="mt-3 text-sm text-neutral-500">Sign in with {app}</p>
            <p className="mt-1 font-semibold">My Agent App wants to access your {app} account</p>
            <ul className="mt-3 space-y-1 text-left text-sm text-neutral-700">
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" />Only the scopes you chose in the earlier step</li>
              <li className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-emerald-600" />You can remove access at any time</li>
            </ul>
            <div className="mt-4 flex justify-center gap-2">
              <button onClick={() => setPhase("idle")} disabled={phase === "exchanging"} className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:bg-neutral-50">Cancel</button>
              <button onClick={allow} disabled={phase === "exchanging"} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90">
                {phase === "exchanging" ? <><Loader2 className="h-4 w-4 animate-spin" />Getting tokens…</> : "Allow"}
              </button>
            </div>
          </div>
        )}
        {phase === "connected" && (
          <div className="mt-2 space-y-1.5 text-sm">
            <p className="flex items-center gap-2 text-emerald-700"><Check className="h-4 w-4" />User approved on {app}&apos;s consent screen</p>
            <p className="flex items-center gap-2 text-emerald-700"><Check className="h-4 w-4" />Code exchanged for an access token and a refresh token</p>
            <p className="flex items-center gap-2 text-emerald-700"><Check className="h-4 w-4" />Tokens stored {mode === "composio" ? "by Composio" : "on your server"}, per user</p>
            <button onClick={() => setPhase("idle")} className="mt-1 text-xs font-medium text-neutral-500 underline">Run the test again</button>
          </div>
        )}
        <p className="mt-3 text-xs text-neutral-500">{info.test}</p>
      </div>

      {phase === "connected" && (
        <div className="mt-5 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="flex items-center gap-2 text-lg font-semibold text-emerald-900"><PartyPopper className="h-5 w-5" />Setup complete</p>
          <p className="mt-1 text-sm text-emerald-900">Your {app} OAuth app is created{review ? ", sent for review," : ""} and connected. Your agent can now act in {app} for every user who clicks Allow.</p>
          {review && <p className="mt-1 text-sm text-emerald-900">Until the review is approved, test with your own account and the provider&apos;s test-user limits.</p>}
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/" className="rounded-lg bg-emerald-700 px-3.5 py-2 text-sm font-semibold text-white hover:bg-emerald-800">Set up another app</Link>
            <Link href="/connect" className="rounded-lg border border-emerald-300 bg-white px-3.5 py-2 text-sm font-semibold text-emerald-800 hover:bg-emerald-100">Let your AI tool do the next one</Link>
          </div>
        </div>
      )}
    </div>
  );
}

export function CopyField({ value, multiline = false, wrap = false }: { value: string; multiline?: boolean; wrap?: boolean }) {
  const [ok, setOk] = useState(false);
  const copy = async () => { try { await navigator.clipboard.writeText(value); setOk(true); setTimeout(() => setOk(false), 1500); } catch {} };
  return (
    <div className="mt-1.5 flex items-start gap-2 rounded-lg border border-border bg-white p-1.5 pl-3">
      {multiline ? <pre className={`min-w-0 flex-1 py-1 font-mono text-xs leading-relaxed text-neutral-800 ${wrap ? "whitespace-pre-wrap break-words" : "overflow-x-auto"}`}>{value}</pre> : <code className="min-w-0 flex-1 truncate py-1.5 font-mono text-xs text-neutral-800">{value}</code>}
      <button onClick={copy} aria-label="Copy" className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md border border-border px-2.5 text-xs font-medium hover:bg-neutral-50">{ok ? <><Check className="h-3.5 w-3.5 text-emerald-600" />Copied</> : <><Copy className="h-3.5 w-3.5" />Copy</>}</button>
    </div>
  );
}
