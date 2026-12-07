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
    ["search_guides", "Find apps that already have a guide"],
    ["get_guide", "The full runbook for an app; researches new apps live first"],
    ["get_step", "One step at a time, marked AGENT or HUMAN"],
    ["connect_agent", "Redirect URI, where the credentials go, and how to test"],
  ];
  return (
    <main className="mx-auto w-full max-w-5xl px-6 py-8">
      <Link href="/" className="no-print -ml-2 mb-5 inline-flex min-h-10 items-center gap-1.5 rounded-lg px-2 text-sm text-neutral-500 hover:bg-neutral-100 hover:text-foreground"><ArrowLeft className="h-4 w-4" />All apps</Link>
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-primary">For AI tools and custom agents</p>
      <h1 className="mt-3 font-display text-4xl font-semibold tracking-tight">Let your AI tool set up OAuth apps for you</h1>
      <p className="mt-3 max-w-2xl text-neutral-600">Connect OAuth Guides once over MCP. Then ask your agent to set up any app: it gets the guide (researching new apps live), does the agent steps itself, asks you at the human steps, and finishes by connecting your agent.</p>

      {/* How the work is split */}
      <ol className="mt-8 grid gap-3 sm:grid-cols-4">
        {[[MessageSquare, "You ask", "\"Set up a HubSpot OAuth app for my agent.\""], [Bot, "Agent gets the guide", "get_guide returns every step, marked AGENT or HUMAN"], [User, "You do the human steps", "Sign in, accept terms, store the secret, submit review"], [Plug, "Agent connects", "Redirect URI, credentials in place, test user approves"]].map(([I, t, d], k) => {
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

      <h2 className="mt-10 flex items-center gap-2 text-xl font-semibold tracking-tight"><Code2 className="h-5 w-5" />Your own agent</h2>
      <p className="mt-1 text-sm text-neutral-600">Use any MCP client library with the URL above, or plain HTTP:</p>
      <div className="mt-3 grid gap-4 md:grid-cols-2">
        <div className="min-w-0 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">Get a runbook (markdown, ready for a prompt)</p>
          <CopyField value={`curl ${o}/api/guides/hubspot?format=md`} />
          <p className="mt-3 text-sm font-semibold">Research a new app live</p>
          <CopyField value={`curl -N -X POST ${o}/api/generate -H 'content-type: application/json' -d '{"query":"Wix"}'`} />
        </div>
        <div className="min-w-0 rounded-xl border border-border bg-card p-4">
          <p className="text-sm font-semibold">Call an MCP tool directly</p>
          <CopyField multiline value={`curl -X POST ${mcp} \\\n  -H 'content-type: application/json' \\\n  -H 'accept: application/json, text/event-stream' \\\n  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call",\n       "params":{"name":"get_guide","arguments":{"app":"hubspot"}}}'`} />
        </div>
      </div>
      <p className="mt-6 text-sm text-neutral-500">Steps that need you stay with you: signing in, accepting a provider&apos;s terms, storing the client secret and submitting a review. A well-behaved agent never asks you to paste a secret into the chat. Machine-readable summary: <a href={`${o}/llms.txt`} className="text-primary underline">/llms.txt</a></p>
    </main>
  );
}
