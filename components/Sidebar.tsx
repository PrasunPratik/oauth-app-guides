"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { BookOpen, Bot, LayoutDashboard, PanelLeftClose, PanelLeftOpen, Plus, UserRound } from "lucide-react";
import type { User } from "@/lib/user";

const NAV = [
  { label: "Dashboard", href: "/", Icon: LayoutDashboard, on: (p: string) => p === "/" || p.startsWith("/session") },
  { label: "Guides", href: "/guides", Icon: BookOpen, on: (p: string) => p.startsWith("/guide") },
  { label: "AI tools", href: "/ai-tools", Icon: Bot, on: (p: string) => p.startsWith("/ai-tools") },
];
const initials = (n: string) => n.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();

export default function Sidebar({ user }: { user: User }) {
  const p = usePathname();
  // Hide or show the sidebar labels; the choice is remembered on this device.
  const [mini, setMini] = useState(false);
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the saved choice is only readable in the browser
  useEffect(() => setMini(localStorage.getItem("og:sidebar") === "mini"), []);
  const toggle = () => { const v = !mini; setMini(v); localStorage.setItem("og:sidebar", v ? "mini" : "full"); };
  const Toggle = mini ? PanelLeftOpen : PanelLeftClose;
  const row = (on: boolean) => `flex h-10 items-center gap-3 rounded-lg ${mini ? "justify-center" : "px-2.5"} text-sm transition-colors ${on ? "bg-neutral-100 font-semibold text-foreground" : "text-neutral-600 hover:bg-neutral-50 hover:text-foreground"}`;
  return (
    <>
      <aside className={`no-print sticky top-0 hidden h-screen shrink-0 flex-col border-r border-border bg-card transition-[width] duration-200 md:flex ${mini ? "w-16" : "w-60"}`}>
        <div className={`flex h-16 items-center ${mini ? "justify-center" : "justify-between pl-4 pr-2"}`}>
          {!mini && (
            <Link href="/" className="flex items-center gap-2.5">
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-black font-display text-xs font-semibold text-white">OG</span>
              <span className="leading-tight"><span className="block font-display text-lg font-semibold tracking-tight">OG</span><span className="block text-[11px] text-neutral-500">OAuth Guide</span></span>
            </Link>
          )}
          <button onClick={toggle} aria-label={mini ? "Show sidebar" : "Hide sidebar"} title={mini ? "Show sidebar" : "Hide sidebar"} className="grid h-9 w-9 place-items-center rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-foreground"><Toggle className="h-5 w-5" /></button>
        </div>
        <div className="px-3 pb-2"><Link href="/guides" title={mini ? "Set up an app" : undefined} aria-label="Set up an app" className="flex h-10 items-center justify-center gap-2 rounded-lg bg-primary text-sm font-semibold text-white hover:bg-primary/90"><Plus className="h-4 w-4" />{!mini && "Set up an app"}</Link></div>
        <nav className="flex flex-col gap-0.5 px-3 py-2">
          {NAV.map(({ label, href, Icon, on }) => <Link key={href} href={href} title={mini ? label : undefined} aria-label={label} aria-current={on(p) ? "page" : undefined} className={row(on(p))}><Icon className="h-5 w-5 shrink-0" />{!mini && label}</Link>)}
        </nav>
        <div className="mt-auto border-t border-border p-3">
          <Link href="/account" aria-current={p.startsWith("/account") ? "page" : undefined} title={mini ? user.name : undefined} className={`flex items-center gap-2.5 rounded-lg p-2 ${mini ? "justify-center" : ""} ${p.startsWith("/account") ? "bg-neutral-100" : "hover:bg-neutral-50"}`}>
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm font-semibold text-primary">{initials(user.name)}</span>
            {!mini && <span className="min-w-0 leading-tight"><span className="block truncate text-sm font-semibold">{user.name}</span><span className="block truncate text-xs text-neutral-500">{user.company}</span></span>}
          </Link>
        </div>
      </aside>

      {/* Phones: bottom tab bar */}
      <nav aria-label="Main" className="no-print fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-border bg-card/95 backdrop-blur md:hidden">
        {[...NAV, { label: "Account", href: "/account", Icon: UserRound, on: (x: string) => x.startsWith("/account") }].map(({ label, href, Icon, on }) => (
          <Link key={href} href={href} aria-current={on(p) ? "page" : undefined} className={`flex h-16 flex-col items-center justify-center gap-1 text-[11px] font-medium ${on(p) ? "text-primary" : "text-neutral-500"}`}><Icon className="h-5 w-5" />{label}</Link>
        ))}
      </nav>
    </>
  );
}
