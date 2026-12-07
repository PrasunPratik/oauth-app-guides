"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, LogOut, Plug } from "lucide-react";
import { USER_COOKIE, type User } from "@/lib/user";

type Member = { name: string; email: string; role: string; invited?: boolean };
type Composio = { project: string; keyEnd: string; since: string } | null;
const TEAM: Member[] = [
  { name: "Priya Shah", email: "priya@acme-agents.dev", role: "Admin" },
  { name: "Sam Lee", email: "sam@acme-agents.dev", role: "Member" },
];
const load = <T,>(k: string, d: T): T => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; } };
const keep = (k: string, v: unknown) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// Account and settings: profile, team, the Composio account keys go to, and sign out. Saved in the browser for the prototype.
export default function Account({ user }: { user: User }) {
  const router = useRouter();
  const [p, setP] = useState(user);
  const [saved, setSaved] = useState(false);
  const [team, setTeam] = useState<Member[]>(TEAM);
  const [invite, setInvite] = useState("");
  const [comp, setComp] = useState<Composio>({ project: "acme-agents-prod", keyEnd: "3f9a", since: "2 Dec 2026" });
  const [key, setKey] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { setTeam(load("og:team", TEAM)); setComp(load("og:composio", { project: "acme-agents-prod", keyEnd: "3f9a", since: "2 Dec 2026" })); }, []); // eslint-disable-line react-hooks/set-state-in-effect -- settings live in the browser

  const saveProfile = (e: React.FormEvent) => {
    e.preventDefault();
    document.cookie = `${USER_COOKIE}=${encodeURIComponent(JSON.stringify(p))}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
    setSaved(true); setTimeout(() => setSaved(false), 1800); router.refresh();
  };
  const sendInvite = (e: React.FormEvent) => {
    e.preventDefault();
    if (!invite.includes("@")) return;
    const next = [...team, { name: invite.split("@")[0], email: invite, role: "Member", invited: true }];
    setTeam(next); keep("og:team", next); setInvite("");
  };
  const connect = (e: React.FormEvent) => {
    e.preventDefault();
    if (key.trim().length < 8) return;
    setBusy(true);
    setTimeout(() => { const c = { project: "acme-agents-prod", keyEnd: key.trim().slice(-4), since: new Date().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) }; setComp(c); keep("og:composio", c); setKey(""); setBusy(false); }, 900);
  };
  const signOut = () => { document.cookie = `${USER_COOKIE}=; path=/; max-age=0`; router.replace("/login"); };

  const input = "h-10 w-full rounded-lg border border-border bg-white px-3 text-sm outline-none focus:border-primary";
  return (
    <main className="mx-auto w-full max-w-3xl px-6 py-8">
      <h1 className="font-display text-3xl font-semibold tracking-tight">Account and settings</h1>

      <Card title="Profile">
        <form onSubmit={saveProfile} className="grid gap-3 sm:grid-cols-2">
          <Field label="Name"><input className={input} value={p.name} onChange={(e) => setP({ ...p, name: e.target.value })} /></Field>
          <Field label="Work email"><input className={input} type="email" value={p.email} onChange={(e) => setP({ ...p, email: e.target.value })} /></Field>
          <Field label="Company"><input className={input} value={p.company} onChange={(e) => setP({ ...p, company: e.target.value })} /></Field>
          <div className="flex items-end"><button className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-neutral-950 px-4 text-sm font-semibold text-white hover:bg-neutral-800">{saved ? <><Check className="h-4 w-4" />Saved</> : "Save"}</button></div>
        </form>
      </Card>

      <Card title="Team" note="Teammates see the same apps and guides.">
        <ul className="divide-y divide-border rounded-lg border border-border">
          {[{ name: p.name, email: p.email, role: "Owner" }, ...team].map((m) => (
            <li key={m.email} className="flex items-center justify-between gap-3 px-3 py-2.5 text-sm">
              <span className="min-w-0"><span className="block truncate font-medium">{m.name}</span><span className="block truncate text-xs text-neutral-500">{m.email}</span></span>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ${"invited" in m && m.invited ? "bg-amber-100 text-amber-800" : "bg-neutral-100 text-neutral-600"}`}>{"invited" in m && m.invited ? "Invited" : m.role}</span>
            </li>
          ))}
        </ul>
        <form onSubmit={sendInvite} className="mt-3 flex gap-2">
          <label htmlFor="invite" className="sr-only">Teammate email</label>
          <input id="invite" type="email" value={invite} onChange={(e) => setInvite(e.target.value)} placeholder="teammate@company.com" className={input} />
          <button className="h-10 shrink-0 rounded-lg border border-border px-4 text-sm font-semibold hover:bg-neutral-50">Invite</button>
        </form>
      </Card>

      <Card title="Composio connection" note="Where your OAuth app keys go at the end of every setup.">
        {comp ? (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm">
            <span><span className="flex items-center gap-1.5 font-semibold text-emerald-800"><Check className="h-4 w-4" />Connected</span><span className="mt-0.5 block text-emerald-900">Project {comp.project} · key ending {comp.keyEnd} · since {comp.since}</span></span>
            <button onClick={() => { setComp(null); keep("og:composio", null); }} className="text-sm font-medium text-red-600 hover:underline">Disconnect</button>
          </div>
        ) : (
          <form onSubmit={connect} className="flex gap-2">
            <label htmlFor="ck" className="sr-only">Composio API key</label>
            <input id="ck" type="password" value={key} onChange={(e) => setKey(e.target.value)} placeholder="Composio API key" className={input} />
            <button disabled={busy} className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-lg bg-primary px-4 text-sm font-semibold text-white disabled:opacity-60">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plug className="h-4 w-4" />}Connect</button>
          </form>
        )}
      </Card>

      <div className="mt-6">
        <button onClick={signOut} className="inline-flex h-10 items-center gap-2 rounded-lg border border-border px-4 text-sm font-semibold text-red-600 hover:bg-red-50"><LogOut className="h-4 w-4" />Sign out</button>
      </div>
    </main>
  );
}

const Card = ({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) => (
  <section className="mt-6 rounded-2xl border border-border bg-card p-5">
    <h2 className="font-semibold">{title}</h2>
    {note && <p className="mt-0.5 text-sm text-neutral-500">{note}</p>}
    <div className="mt-4">{children}</div>
  </section>
);
const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <label className="block text-sm"><span className="mb-1 block font-medium text-neutral-700">{label}</span>{children}</label>
);
