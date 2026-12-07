"use client";
import { useEffect, useState } from "react";
import { Check, Code2, Loader2 } from "lucide-react";
import { CopyField } from "@/components/ConnectStep";

// Pick your AI tool, follow three short steps, and it shows as Connected.
type Key = "claude-code" | "claude" | "cursor" | "chatgpt" | "antigravity" | "api";
type Tool = { key: Key; name: string; tagline: string; logo?: string };
export const AI_TOOLS: Tool[] = [
  { key: "claude-code", name: "Claude Code", tagline: "Terminal coding agent", logo: "/ai-tools/claude.jpg" },
  { key: "claude", name: "Claude", tagline: "Desktop, web and mobile", logo: "/ai-tools/claude.jpg" },
  { key: "cursor", name: "Cursor", tagline: "AI code editor", logo: "/ai-tools/cursor.png" },
  { key: "chatgpt", name: "ChatGPT", tagline: "Pro, Team, Enterprise or Edu", logo: "/ai-tools/chatgpt.jpg" },
  { key: "antigravity", name: "Antigravity", tagline: "Google's AI IDE", logo: "/ai-tools/antigravity.png" },
  { key: "api", name: "Your own agent", tagline: "Any code, over the API" },
];
const STORE = "oauth-guides:connected";

function setup(k: Key, origin: string, app: string) {
  const mcp = `${origin}/api/mcp`;
  const json = (o: object) => JSON.stringify(o, null, 2);
  switch (k) {
    case "claude-code": return { steps: ["Run this in your terminal.", "Start Claude Code and type /mcp to see oauth-guides.", `Ask: "Set up a ${app} OAuth app for my agent."`], code: `claude mcp add --transport http oauth-guides ${mcp}`, label: "Run in terminal" };
    case "claude": return { steps: ["Open Settings → Connectors in Claude.", "Click Add custom connector and paste the link below.", `Ask: "Set up a ${app} OAuth app for my agent."`], code: mcp, label: "Server link" };
    case "cursor": return { steps: ["Open Cursor Settings → MCP and paste the config below.", "Save. Restart Cursor if it doesn't show up.", `Ask: "Set up a ${app} OAuth app for my agent."`], code: json({ mcpServers: { "oauth-guides": { url: mcp } } }), label: "Paste into mcp.json", multi: true };
    case "chatgpt": return { steps: ["Open Settings → Connectors and turn on Developer mode.", "Add a custom connector and paste the link below.", `Ask: "Set up a ${app} OAuth app for my agent."`], code: mcp, label: "Server link" };
    case "antigravity": return { steps: ["Edit ~/.gemini/antigravity/mcp_config.json and paste the config below.", "Restart Antigravity.", `Ask: "Set up a ${app} OAuth app for my agent."`], code: json({ mcpServers: { "oauth-guides": { serverUrl: mcp } } }), label: "Paste into mcp_config.json", multi: true };
    case "api": return { steps: ["Start a session from your agent.", "Report each step as it runs. Send the person the watch link for their steps.", "Send keys to /keys. They go to Composio."], code: `curl -X POST ${origin}/api/sessions -H 'content-type: application/json' \\\n  -d '{"app":"${app.toLowerCase()}","agent":"My agent","capabilities":["api","browser"]}'`, label: "Start a session", multi: true };
  }
}

export default function AiToolPicker({ app = "Slack", compact = false }: { app?: string; compact?: boolean }) {
  const [origin, setOrigin] = useState("https://oauth-guides-two.vercel.app");
  const [pick, setPick] = useState<Key | null>(null);
  const [connected, setConnected] = useState<Record<string, string>>({});
  const [checking, setChecking] = useState(false);
  useEffect(() => {
    setOrigin(location.origin); // eslint-disable-line react-hooks/set-state-in-effect -- the site's own address is only known in the browser
    try { setConnected(JSON.parse(localStorage.getItem(STORE) || "{}")); } catch {}
  }, []);
  const save = (next: Record<string, string>) => { setConnected(next); try { localStorage.setItem(STORE, JSON.stringify(next)); } catch {} };
  const connect = (k: Key) => {
    setChecking(true);
    setTimeout(() => { save({ ...connected, [k]: new Date().toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" }) }); setChecking(false); }, 900);
  };
  const s = pick && setup(pick, origin, app);
  const tool = AI_TOOLS.find((t) => t.key === pick);
  const done = Object.keys(connected);

  return (
    <div>
      {compact ? (
        <div className={`grid grid-cols-2 gap-2.5 sm:grid-cols-3 ${compact ? "" : "md:grid-cols-6"}`}>
        {AI_TOOLS.map((t) => {
          const on = pick === t.key, ok = !!connected[t.key];
          return (
            <button key={t.key} type="button" onClick={() => setPick(on ? null : t.key)} aria-pressed={on}
              className={`relative flex flex-col items-center gap-1.5 rounded-xl border bg-white p-3 text-center transition hover:border-primary/60 hover:bg-primary/5 ${on ? "border-primary bg-primary/5 ring-2 ring-primary/30" : "border-border"}`}>
              {ok && <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white" aria-label="Connected"><Check className="h-3 w-3" /></span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {t.logo ? <img src={t.logo} alt="" width={40} height={40} className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-full bg-neutral-900 text-white"><Code2 className="h-5 w-5" /></span>}
              <span className="text-sm font-semibold">{t.name}</span>
              <span className={`text-[11px] ${ok ? "font-medium text-emerald-700" : "text-neutral-500"}`}>{ok ? "Connected" : t.tagline}</span>
            </button>
          );
        })}
      </div>

      ) : (
        <section className="rounded-xl border border-border bg-card p-4">
          <Head n={1} t="Choose your AI tool" />
          <div className="mt-3">
      <div className={`grid grid-cols-2 gap-2.5 sm:grid-cols-3 ${compact ? "" : "md:grid-cols-6"}`}>
        {AI_TOOLS.map((t) => {
          const on = pick === t.key, ok = !!connected[t.key];
          return (
            <button key={t.key} type="button" onClick={() => setPick(on ? null : t.key)} aria-pressed={on}
              className={`relative flex flex-col items-center gap-1.5 rounded-xl border bg-white p-3 text-center transition hover:border-primary/60 hover:bg-primary/5 ${on ? "border-primary bg-primary/5 ring-2 ring-primary/30" : "border-border"}`}>
              {ok && <span className="absolute right-2 top-2 grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white" aria-label="Connected"><Check className="h-3 w-3" /></span>}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {t.logo ? <img src={t.logo} alt="" width={40} height={40} className="h-10 w-10 rounded-full object-cover" /> : <span className="grid h-10 w-10 place-items-center rounded-full bg-neutral-900 text-white"><Code2 className="h-5 w-5" /></span>}
              <span className="text-sm font-semibold">{t.name}</span>
              <span className={`text-[11px] ${ok ? "font-medium text-emerald-700" : "text-neutral-500"}`}>{ok ? "Connected" : t.tagline}</span>
            </button>
          );
        })}
      </div>

          </div>
        </section>
      )}
      {s && tool && (
        <div className="mt-4 rounded-xl border border-border bg-card p-4">
          {compact ? <p className="font-semibold">Connect {tool.name}</p> : <Head n={2} t={`Connect ${tool.name}`} />}
          <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm text-neutral-700">{s.steps.map((x) => <li key={x}>{x}</li>)}</ol>
          <p className="mt-3 text-xs font-medium text-neutral-500">{s.label}</p>
          <CopyField value={s.code} multiline={"multi" in s && s.multi} wrap />
          <div className="mt-4 flex flex-wrap items-center gap-3">
            {connected[tool.key]
              ? <p className="inline-flex items-center gap-2 text-sm font-semibold text-emerald-700"><span className="grid h-5 w-5 place-items-center rounded-full bg-emerald-500 text-white"><Check className="h-3 w-3" /></span>{tool.name} is connected</p>
              : <button onClick={() => connect(tool.key)} disabled={checking} className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-neutral-950 px-4 text-sm font-semibold text-white hover:bg-neutral-800 disabled:opacity-60">{checking ? <><Loader2 className="h-4 w-4 animate-spin" />Checking connection</> : <><Check className="h-4 w-4" />I added it</>}</button>}
          </div>
        </div>
      )}

      {!compact && !tool && <p className="mt-3 px-1 text-xs text-neutral-500">Pick a tool above to see its setup steps.</p>}
      {!compact && (
        <div className="mt-4 overflow-hidden rounded-xl border border-border bg-card">
          <div className="border-b border-border px-4 py-3"><p className="text-sm font-semibold">Connected tools</p><p className="text-xs text-neutral-500">Remove a tool anytime to disconnect it.</p></div>
          <table className="w-full text-sm">
            <thead><tr className="text-left text-xs uppercase tracking-wide text-neutral-500"><th className="px-4 py-2 font-medium">Tool</th><th className="px-4 py-2 font-medium">Access</th><th className="px-4 py-2 font-medium">Connected</th><th className="px-4 py-2" /></tr></thead>
            <tbody className="divide-y divide-border">
              {done.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-sm text-neutral-500">Nothing connected yet. Follow the steps above to add one.</td></tr>}
              {AI_TOOLS.filter((t) => connected[t.key]).map((t) => (
                <tr key={t.key}>
                  <td className="px-4 py-2.5 font-medium">{t.name}</td>
                  <td className="px-4 py-2.5 text-neutral-600">Read guides, run setup sessions</td>
                  <td className="px-4 py-2.5 text-neutral-600">{connected[t.key]}</td>
                  <td className="px-4 py-2.5 text-right"><button onClick={() => { const n = { ...connected }; delete n[t.key]; save(n); }} className="text-sm font-medium text-red-600 hover:underline">Remove</button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

const Head = ({ n, t }: { n: number; t: string }) => (
  <div className="flex items-center gap-2"><span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-primary text-[11px] font-semibold text-white">{n}</span><h2 className="text-sm font-semibold">{t}</h2></div>
);
