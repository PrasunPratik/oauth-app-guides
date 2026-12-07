"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Bot, Check, Code2, ExternalLink, Globe, Hand, Hourglass, KeyRound, Loader2, Lock, Plug, Terminal, X, Zap } from "lucide-react";
import Logo from "@/components/Logo";
import { CopyField } from "@/components/ConnectStep";
import type { Session, Status } from "@/lib/sessions";
import type { Method } from "@/lib/methods";
import { upsertApp } from "@/lib/myapps";

const M: Record<Method, { label: string; Icon: typeof Zap; cls: string }> = {
  api: { label: "API", Icon: Zap, cls: "bg-violet-100 text-violet-700" },
  cli: { label: "Command line", Icon: Terminal, cls: "bg-violet-100 text-violet-700" },
  browser: { label: "Browser", Icon: Globe, cls: "bg-violet-100 text-violet-700" },
  human: { label: "You", Icon: Hand, cls: "bg-neutral-900 text-white" },
};
const S: Record<Status, { label: string; cls: string }> = {
  todo: { label: "To do", cls: "bg-neutral-100 text-neutral-500" },
  working: { label: "Agent working", cls: "bg-violet-100 text-violet-700" },
  needs_you: { label: "Your turn", cls: "bg-amber-100 text-amber-800" },
  done: { label: "Done", cls: "bg-emerald-100 text-emerald-700" },
  failed: { label: "Failed", cls: "bg-red-100 text-red-700" },
};
const VIA = { mcp: "over MCP", api: "over the API", demo: "over MCP" } as const;

// Recompute what comes next after a local change (same rules as the server's getSession).
function settle(x: Session): Session {
  const next = x.steps.find((st) => st.status !== "done")?.n;
  return { ...x, next, waitingForYou: x.steps.some((st) => st.status === "needs_you"), complete: x.steps.every((st) => st.status === "done") };
}

export default function LiveSession({ initial, logo, wait, review, runDemo, local = false }: { initial: Session; logo?: string; wait: string; review: boolean; runDemo: boolean; local?: boolean }) {
  const [s, setS] = useState(initial);
  const at = () => new Date().toISOString();
  const setStep = (n: number, status: Status, by: "agent" | "human", note?: string) =>
    setS((cur) => settle({ ...cur, steps: cur.steps.map((st) => (st.n === n ? { ...st, status, by, note, at: at() } : st)) }));
  const setKeys = (clientId: string) =>
    setS((cur) => settle({
      ...cur, keys: { authConfigId: `ac_${Math.random().toString(36).slice(2, 14)}`, clientIdEnd: clientId.slice(-4), demo: true },
      steps: cur.steps.map((st) => (st.n === cur.steps.length - 1 ? { ...st, status: "done", by: "human", at: at() } : st)),
    }));
  const busy = useRef(false);
  // Keep this setup on the dashboard with its live status.
  useEffect(() => {
    const step = s.steps.find((x) => x.n === s.next);
    upsertApp({
      slug: s.slug, app: s.app, logo, via: s.agent, href: `/session/${s.id}`,
      ...(s.complete
        ? { status: review ? "waiting" : "done", next: review ? `Approval: ${wait.toLowerCase()} wait. Keys saved to Composio · ${s.keys?.authConfigId ?? ""}` : `Keys saved to Composio · ${s.keys?.authConfigId ?? ""}` }
        : s.waitingForYou && step
          ? { status: "needs_you", next: `Your turn: ${step.title}` }
          : { status: "agent", next: `${s.agent} is on step ${s.next ?? 1} of ${s.steps.length}${step ? `: ${step.title.toLowerCase()}` : ""}` }),
    });
  }, [s, logo, review, wait]);
  const load = useCallback(async () => {
    if (local) return;
    const r = await fetch(`/api/sessions/${initial.id}?view=page`, { cache: "no-store" });
    if (r.ok) setS(await r.json());
  }, [initial.id, local]);
  // Live progress: poll while the session is open.
  useEffect(() => {
    if (s.complete || local) return;
    const t = setInterval(load, 2000);
    return () => clearInterval(t);
  }, [load, s.complete, local]);

  const report = async (n: number, status: Status, by: "agent" | "human", note?: string) => {
    if (local) { setStep(n, status, by, note); return; }
    await fetch(`/api/sessions/${s.id}/steps/${n}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ status, by, note }) });
    await load();
  };

  // Demo agent: a stand-in that calls the same session API a real agent would. Nothing touches any account.
  useEffect(() => {
    if (!runDemo || busy.current || s.complete) return;
    const nx = s.next ? s.steps[s.next - 1] : undefined;
    if (!nx || nx.status === "needs_you" || nx.status === "working" || s.waitingForYou) return;
    busy.current = true;
    (async () => {
      if (nx.method === "human") await report(nx.n, "needs_you", "agent", "Handed to you");
      else if (nx.n === s.steps.length - 1) {
        // Keys step done by the agent: it sends demo keys to the same endpoint a real agent would (no Composio key, so a demo ID).
        await report(nx.n, "working", "agent");
        await new Promise((r) => setTimeout(r, 900));
        if (local) setKeys("7194028315.8462013957");
        else await fetch(`/api/sessions/${s.id}/keys`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ clientId: "7194028315.8462013957", clientSecret: "f3a9c1e07b5d42e8a6c3" }) });
        await load();
      } else {
        await report(nx.n, "working", "agent");
        await new Promise((r) => setTimeout(r, 1300));
        await report(nx.n, "done", "agent", nx.n === s.steps.length ? "Connect link created with Composio" : nx.method === "api" ? "Done through the provider's API" : nx.method === "cli" ? "Done from the command line" : "Done in the browser");
      }
      busy.current = false;
    })();
  });

  const done = s.steps.filter((x) => x.status === "done").length;
  const KEYS = s.steps.length - 1, CONNECT = s.steps.length;

  return (
    <div>
      <Link href={`/guide/${s.slug}`} className="no-print -ml-2 mb-5 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-neutral-500 hover:bg-neutral-100 hover:text-foreground"><ArrowLeft className="h-4 w-4" />{s.app} guide</Link>

      <section className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-center gap-3">
          <Logo src={logo} name={s.app} size={44} />
          <div className="min-w-[14rem] flex-1">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">Setup session · {s.id}</p>
            <h1 className="font-display text-2xl font-semibold tracking-tight sm:text-3xl">{s.agent} is setting up {s.app}</h1>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-violet-100 px-3 py-1.5 text-sm font-semibold text-violet-800"><Bot className="h-4 w-4" />{VIA[s.via]}</span>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
          <div className="h-1.5 w-40 overflow-hidden rounded-full bg-neutral-100"><div className="h-full bg-emerald-500 transition-all" style={{ width: `${(done / s.steps.length) * 100}%` }} /></div>
          <span className="font-medium">{done} of {s.steps.length} done</span>
          <span className="text-neutral-500">Agent can use: {s.caps.length ? s.caps.map((c) => ({ api: "APIs", browser: "a browser", shell: "a command line" })[c]).join(", ") : "nothing (every step is yours)"}</span>
          {!s.complete && <span className="inline-flex items-center gap-1.5 text-neutral-500"><span className="h-2 w-2 animate-pulse rounded-full bg-emerald-500" />Live</span>}
        </div>
      </section>

      <ol className="mt-6 space-y-2">
        {s.steps.map((x) => {
          const mine = x.status === "needs_you" || (x.method === "human" && x.n === s.next && x.status === "todo");
          const open = mine || (x.n === KEYS && x.n === s.next) || (x.n === CONNECT && (x.n === s.next || s.complete));
          const { Icon } = M[x.method];
          return (
            <li key={x.n} className={`rounded-2xl border bg-card p-4 shadow-sm ${mine ? "border-amber-300 ring-1 ring-amber-200" : x.status === "working" ? "border-violet-300" : "border-border"}`}>
              <div className="flex flex-wrap items-center gap-3">
                <span className={`grid h-7 w-7 shrink-0 place-items-center rounded-full text-xs font-semibold ${x.status === "done" ? "bg-emerald-500 text-white" : "bg-neutral-100 text-neutral-600"}`}>{x.status === "done" ? <Check className="h-4 w-4" /> : x.status === "working" ? <Loader2 className="h-4 w-4 animate-spin text-violet-600" /> : x.status === "failed" ? <X className="h-4 w-4 text-red-600" /> : x.n}</span>
                <p className="min-w-[10rem] flex-1 font-medium">{x.title}</p>
                <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium ${M[x.method].cls}`}><Icon className="h-3 w-3" />{M[x.method].label}</span>
                <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${S[x.status].cls}`}>{S[x.status].label}</span>
              </div>
              {x.note && x.status !== "needs_you" && <p className="mt-1.5 pl-10 text-xs text-neutral-500">{x.note}</p>}

              {open && x.n < KEYS && (
                <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:ml-10">
                  <p className="flex items-center gap-2 text-sm font-semibold text-amber-900"><Hand className="h-4 w-4" />Your turn. The agent waits here.</p>
                  <p className="mt-1 max-w-prose text-sm text-neutral-700">{x.detail}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {x.url && <a href={x.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3.5 py-2 text-sm font-semibold text-white hover:bg-primary/90">Open this page<ExternalLink className="h-3.5 w-3.5" /></a>}
                    <button onClick={() => report(x.n, "done", "human")} className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-3.5 py-2 text-sm font-semibold text-white hover:bg-neutral-800"><Check className="h-4 w-4" />I did it, continue</button>
                  </div>
                </div>
              )}
              {open && x.n === KEYS && !s.keys && <KeysForm id={s.id} app={s.app} onSaved={load} onLocal={local ? setKeys : undefined} wait={wait} review={review} />}
              {x.n === KEYS && s.keys && (
                <p className="mt-2 flex flex-wrap items-center gap-2 pl-10 text-sm text-neutral-700"><Lock className="h-4 w-4 text-emerald-600" />Saved to Composio as <code className="rounded bg-neutral-100 px-1.5 py-0.5 font-mono text-xs">{s.keys.authConfigId}</code> (client ID …{s.keys.clientIdEnd}).</p>
              )}
              {open && x.n === CONNECT && s.keys && <ConnectUser app={s.app} ac={s.keys.authConfigId} done={x.status === "done" || x.method !== "human"} onDone={() => report(x.n, "done", "human", "Test user connected")} />}
            </li>
          );
        })}
      </ol>

      {s.complete && (
        <div className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
          <p className="text-lg font-semibold text-emerald-900">Setup complete</p>
          <p className="mt-1 text-sm text-emerald-900">Your agent can now connect {s.app} for every user who clicks Allow.{review ? ` Until ${s.app} approves the app (${wait}), only you and test users can sign in.` : ""}</p>
        </div>
      )}
    </div>
  );
}

function KeysForm({ id, app, onSaved, onLocal, wait, review }: { id: string; app: string; onSaved: () => void; onLocal?: (clientId: string) => void; wait: string; review: boolean }) {
  const [f, setF] = useState({ clientId: "", clientSecret: "", composio: "" });
  const [err, setErr] = useState(""); const [saving, setSaving] = useState(false);
  const save = async () => {
    setSaving(true); setErr("");
    if (onLocal) { onLocal(f.clientId); setSaving(false); setF({ clientId: "", clientSecret: "", composio: "" }); return; }
    const r = await fetch(`/api/sessions/${id}/keys`, { method: "POST", headers: { "content-type": "application/json", ...(f.composio ? { "x-composio-api-key": f.composio } : {}) }, body: JSON.stringify({ clientId: f.clientId, clientSecret: f.clientSecret }) });
    setSaving(false);
    if (!r.ok) { setErr((await r.json().catch(() => ({}))).error || "Could not save."); return; }
    setF({ clientId: "", clientSecret: "", composio: "" }); onSaved();
  };
  const input = "h-10 w-full rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary";
  return (
    <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-4 sm:ml-10">
      <p className="flex items-center gap-2 text-sm font-semibold text-amber-900"><KeyRound className="h-4 w-4" />Your turn: paste the keys from your {app} app</p>
      <p className="mt-1 text-sm text-neutral-700">They go straight to Composio. We never store the secret, and your agent never sees it.</p>
      <div className="mt-3 grid gap-2 sm:grid-cols-2">
        <label className="text-xs font-medium text-neutral-600">Client ID<input value={f.clientId} onChange={(e) => setF({ ...f, clientId: e.target.value })} className={`mt-1 ${input}`} autoComplete="off" /></label>
        <label className="text-xs font-medium text-neutral-600">Client secret<input type="password" value={f.clientSecret} onChange={(e) => setF({ ...f, clientSecret: e.target.value })} className={`mt-1 ${input}`} autoComplete="off" /></label>
        <label className="text-xs font-medium text-neutral-600 sm:col-span-2">Composio API key<input type="password" value={f.composio} onChange={(e) => setF({ ...f, composio: e.target.value })} className={`mt-1 ${input}`} autoComplete="off" /></label>
      </div>
      {err && <p className="mt-2 text-sm text-red-700">{err}</p>}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button onClick={save} disabled={saving || !f.clientId || !f.clientSecret} className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-40">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}Save to Composio</button>
        <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${review ? "text-amber-800" : "text-emerald-700"}`}><Hourglass className="h-3.5 w-3.5" />{review ? `Approval wait: ${wait}. You can test with your own account now.` : "No approval needed."}</span>
      </div>
    </div>
  );
}

function ConnectUser({ app, ac, done, onDone }: { app: string; ac: string; done: boolean; onDone: () => void }) {
  return (
    <div className="mt-3 space-y-3 sm:ml-10">
      <div className="rounded-xl border border-border bg-neutral-50 p-4">
        <p className="flex items-center gap-2 text-sm font-semibold"><Code2 className="h-4 w-4" />In your agent: one connect link per user</p>
        <CopyField multiline value={`// Composio TypeScript SDK\nconst link = await composio.connectedAccounts.initiate(userId, "${ac}");\n// Send link.redirectUrl to the user. They see ${app}'s consent screen and click Allow.\n// Then your agent calls ${app} tools for that user.`} />
      </div>
      {!done && (
        <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-white p-4">
          <p className="min-w-0 flex-1 text-sm text-neutral-700">Try it once with your own {app} account.</p>
          <button onClick={onDone} className="inline-flex items-center gap-1.5 rounded-lg bg-neutral-950 px-3.5 py-2 text-sm font-semibold text-white hover:bg-neutral-800"><Plug className="h-4 w-4" />I connected a test user</button>
        </div>
      )}
    </div>
  );
}
