import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { ArrowLeft, Bot, Code2, MessageSquare, Plug, User } from "lucide-react";
import { CopyField } from "@/components/ConnectStep";

export const metadata: Metadata = { title: "Connect your AI tool to OAuth Guides", description: "Add OAuth Guides to Claude Code, Cursor, Claude Desktop or your own agent over MCP, so it can set up and connect OAuth apps for you." };

export default async function Connect() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "oauth-guides-two.vercel.app";
  const o = `${/^localhost|^127\./.test(host) ? "http" : "https"}://${host}`;
  const mcp = `${o}/api/mcp`;
  const clients = [
    { name: "Claude Code", how: "Run in your terminal:", value: `claude mcp add --transport http oauth-guides ${mcp}` },
    { name: "Cursor", how: "Add to ~/.cursor/mcp.json:", value: JSON.stringify({ mcpServers: { "oauth-guides": { url: mcp } } }, null, 2), multi: true },
    { name: "VS Code", how: "Add to .vscode/mcp.json:", value: JSON.stringify({ servers: { "oauth-guides": { type: "http", url: mcp } } }, null, 2), multi: true },
    { name: "Claude Desktop or claude.ai", how: "Settings → Connectors → Add custom connector, then paste this URL:", value: mcp },
  ];
  const tools = [
    ["start_setup", "Start a session: a plan that fits what your agent can do, and a live link for you"],
    ["report_step", "Report each step: working, done, failed, or needs_you"],
    ["get_session", "Check progress while you do a \"your turn\" step"],
    ["save_keys", "Keys the agent got from a provider API go straight to Composio"],
    ["get_guide", "The full runbook for an app; researches new apps live first"],
    ["search_guides", "Find apps that already have a guide"],
  ];
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <Link href="/" className="no-print -ml-2 mb-5 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-neutral-500 hover:bg-neutral-100 hover:text-foreground"><ArrowLeft className="h-4 w-4" />All apps</Link>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">For AI tools and custom agents</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">Let your AI tool set up OAuth apps for you</h1>
      <p className="mt-3 max-w-2xl text-neutral-600">Connect once over MCP, or call the API from your own agent. Your agent starts a setup session, does the steps it can (through a provider API, the command line or a browser), and sends you a live link for the steps only a person can do. Keys go straight to Composio.</p>

      {/* How the work is split */}
      <ol className="mt-8 grid gap-3 sm:grid-cols-4">
        {[[MessageSquare, "You ask", "\"Set up a Slack OAuth app for my agent.\""], [Bot, "Agent starts a session", "A plan for what it can do, and a live link for you"], [User, "You do your turns", "Sign in, accept terms, paste keys, submit review"], [Plug, "Keys to Composio", "Only ac_... comes back. Users click Allow."]].map(([I, t, d], k) => {
          const Icon = I as typeof Bot;
          return <li key={k} className="rounded-xl border border-border bg-card p-4"><Icon className="h-5 w-5 text-primary" /><p className="mt-2 text-sm font-semibold">{k + 1}. {t as string}</p><p className="mt-1 text-sm text-neutral-600">{d as string}</p></li>;
        })}
      </ol>

      <h2 className="mt-10 text-xl font-semibold tracking-tight">Add it to your AI tool</h2>
      <p className="mt-1 text-sm text-neutral-600">No sign-in or API key. The server only gives guides; it never touches your accounts or credentials.</p>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        {clients.map((c) => (
          <div key={c.name} className="min-w-0 rounded-xl border border-border bg-card p-4">
            <p className="font-semibold">{c.name}</p>
            <p className="mt-1 text-sm text-neutral-600">{c.how}</p>
            <CopyField value={c.value} multiline={c.multi} />
          </div>
        ))}
      </div>

      <h2 className="mt-10 text-xl font-semibold tracking-tight">What your agent can call</h2>
      <div className="mt-3 divide-y divide-border rounded-xl border border-border bg-card">
        {tools.map(([n, d]) => <div key={n} className="flex flex-wrap items-baseline gap-x-4 gap-y-1 px-4 py-3 text-sm"><code className="w-36 shrink-0 font-mono font-semibold text-primary">{n}</code><span className="text-neutral-700">{d}</span></div>)}
      </div>

      <h2 className="mt-10 flex items-center gap-2 text-xl font-semibold tracking-tight"><Code2 className="h-5 w-5" />Your own agent: the API</h2>
      <p className="mt-1 text-sm text-neutral-600">No key needed. Say what your agent can do (<code className="font-mono text-xs">api</code>, <code className="font-mono text-xs">browser</code>, <code className="font-mono text-xs">shell</code>) and you get a plan that fits.</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">1. Start a session</p>
          <CopyField multiline wrap value={`curl -X POST ${o}/api/sessions -H 'content-type: application/json' \\\n  -d '{"app":"slack","agent":"My agent","capabilities":["api"]}'`} />
          <p className="mt-3 text-sm font-semibold">2. Report each step</p>
          <CopyField multiline wrap value={`curl -X POST ${o}/api/sessions/<session>/steps/2 \\\n  -H 'content-type: application/json' -d '{"status":"done"}'`} />
          <p className="mt-3 text-sm font-semibold">3. Send keys straight to Composio</p>
          <CopyField multiline wrap value={`curl -X POST ${o}/api/sessions/<session>/keys \\\n  -H 'x-composio-api-key: <your key>' -H 'content-type: application/json' \\\n  -d '{"clientId":"...","clientSecret":"..."}'`} />
          <p className="mt-2 text-xs text-neutral-500">Without a Composio key you get a demo ID (ac_demo_...). The secret is never stored or sent back.</p>
        </div>
        <div className="min-w-0 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">Read a guide as a runbook</p>
          <CopyField value={`curl ${o}/api/guides/hubspot?format=md`} />
          <p className="mt-3 text-sm font-semibold">Call an MCP tool directly</p>
          <CopyField multiline value={`curl -X POST ${mcp} \\\n  -H 'content-type: application/json' \\\n  -H 'accept: application/json, text/event-stream' \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call",\n       "params":{"name":"start_setup","arguments":{"app":"slack",\n         "capabilities":["api"]}}}'`} />
        </div>
      </div>
      <p className="mt-6 text-sm text-neutral-500">Steps that need you stay with you: signing in, accepting a provider&apos;s terms, storing the client secret and submitting a review. A well-behaved agent never asks you to paste a secret into the chat. Machine-readable summary: <a href={`${o}/llms.txt`} className="text-primary underline">/llms.txt</a></p>
    </main>
  );
}
