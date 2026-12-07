"use client";
/* eslint-disable @next/next/no-img-element */
import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Mail } from "lucide-react";
import { DEMO_USER, USER_COOKIE } from "@/lib/user";
import { seedApps } from "@/lib/myapps";

// Prototype sign-in: any button signs in the demo account and returns to the page that was asked for.
export default function LoginCard() {
  const sp = useSearchParams();
  const next = (sp.get("next") || "/").startsWith("/") ? sp.get("next") || "/" : "/";
  const shared = next.match(/^\/guide\/([a-z0-9-]+)/)?.[1];
  const [busy, setBusy] = useState("");
  const [email, setEmail] = useState("");
  const signIn = (how: string) => {
    setBusy(how);
    const u = { ...DEMO_USER, ...(how === "email" && email.includes("@") ? { email, name: email.split("@")[0].replace(/[._-]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()) } : {}) };
    document.cookie = `${USER_COOKIE}=${encodeURIComponent(JSON.stringify(u))}; path=/; max-age=${60 * 60 * 24 * 30}; samesite=lax`;
    seedApps();
    setTimeout(() => { location.href = next; }, 600);
  };
  const btn = "flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-white text-sm font-semibold hover:bg-neutral-50 disabled:opacity-60";
  return (
    <div className="w-full max-w-sm">
      <div className="flex items-center justify-center gap-2.5">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-black font-display text-sm font-semibold text-white">OG</span>
        <span className="font-display text-2xl font-semibold tracking-tight">OG</span>
      </div>
      <div className="mt-6 rounded-2xl border border-border bg-white p-6 shadow-sm">
        <h1 className="text-center text-xl font-semibold tracking-tight">{shared ? "A guide was shared with you" : "Sign in to OG"}</h1>
        <p className="mt-1.5 text-center text-sm text-neutral-600">{shared ? `Sign in to open the ${shared.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase())} OAuth guide.` : "Set up and track OAuth apps for every platform your agent connects to."}</p>
        <div className="mt-6 space-y-2.5">
          <button onClick={() => signIn("google")} disabled={!!busy} className={btn}>{busy === "google" ? <Loader2 className="h-4 w-4 animate-spin" /> : <img src="/logos/google.svg" alt="" className="h-4 w-4" />}Continue with Google</button>
          <button onClick={() => signIn("github")} disabled={!!busy} className={btn}>{busy === "github" ? <Loader2 className="h-4 w-4 animate-spin" /> : <img src="/logos/github.svg" alt="" className="h-4 w-4" />}Continue with GitHub</button>
        </div>
        <div className="my-5 flex items-center gap-3 text-xs text-neutral-400"><span className="h-px flex-1 bg-border" />or<span className="h-px flex-1 bg-border" /></div>
        <form onSubmit={(e) => { e.preventDefault(); signIn("email"); }} className="space-y-2.5">
          <label htmlFor="email" className="sr-only">Work email</label>
          <input id="email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@company.com" className="h-11 w-full rounded-xl border border-border px-3.5 text-sm outline-none focus:border-primary" />
          <button disabled={!!busy} className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary text-sm font-semibold text-white hover:bg-primary/90 disabled:opacity-60">{busy === "email" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}Continue with email</button>
        </form>
        <p className="mt-4 text-center text-xs text-neutral-500">New here? The same buttons create your account.</p>
      </div>
    </div>
  );
}
