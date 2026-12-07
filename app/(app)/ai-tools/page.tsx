import type { Metadata } from "next";
import { headers } from "next/headers";
import { Bot, Code2, MessageSquare, Plug, User } from "lucide-react";
import { CopyField } from "@/components/ConnectStep";
import AiToolPicker from "@/components/AiToolPicker";

export const metadata: Metadata = { title: "AI tools · OG", description: "Connect Claude, Claude Code, Cursor, ChatGPT, Antigravity or your own agent to OG over MCP, so it can set up OAuth apps for you." };

export default async function AiTools() {
  const h = await headers();
  const host = h.get("x-forwarded-host") || h.get("host") || "oauth-guides-two.vercel.app";
  const o = `${/^localhost|^127\./.test(host) ? "http" : "https"}://${host}`;
  const mcp = `${o}/api/mcp`;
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
      <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">Let your AI tool do the setup</h1>
      <p className="mt-2 max-w-2xl text-neutral-600">Pick your tool and add it once. Then ask it to set up any app. It does what it can and sends you a link for the steps only you can do.</p>

      <div className="mt-6"><AiToolPicker /></div>

      <h2 className="mt-10 text-xl font-semibold tracking-tight">What happens next</h2>
      <ol className="mt-4 grid gap-3 sm:grid-cols-4">
        {[[MessageSquare, "You ask", "\"Set up a Slack OAuth app for my agent.\""], [Bot, "Agent does its steps", "You watch progress on a live link"], [User, "You do yours", "Sign in, accept terms, submit review"], [Plug, "Done", "Keys go to Composio. Users click Allow."]].map(([I, t, d], k) => {
          const Icon = I as typeof Bot;
          return <li key={k} className="rounded-xl border border-border bg-card p-4"><Icon className="h-5 w-5 text-primary" /><p className="mt-2 text-sm font-semibold">{k + 1}. {t as string}</p><p className="mt-1 text-sm text-neutral-600">{d as string}</p></li>;
        })}
      </ol>

      <details className="group mt-10 rounded-2xl border border-border bg-card">
        <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3 text-sm font-semibold">For developers: tools and API<span className="text-neutral-400 group-open:rotate-180">⌄</span></summary>
        <div className="border-t border-border p-4">
      <h2 className="text-lg font-semibold tracking-tight">What your agent can call</h2>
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
        </div>
      </details>
      <p className="mt-6 text-sm text-neutral-500">Steps that need you stay with you: signing in, accepting a provider&apos;s terms, storing the client secret and submitting a review. A well-behaved agent never asks you to paste a secret into the chat. Machine-readable summary: <a href={`${o}/llms.txt`} className="text-primary underline">/llms.txt</a></p>
    </main>
  );
}
