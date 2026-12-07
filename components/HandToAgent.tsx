"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { Bot } from "lucide-react";
import { CopyField } from "@/components/ConnectStep";

// Give this guide to an AI agent: a ready prompt that points at the runbook, or the MCP server for tools like Claude Code.
export default function HandToAgent({ app, slug }: { app: string; slug: string }) {
  const [origin, setOrigin] = useState("https://oauth-guides-two.vercel.app");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the site's own address is only known in the browser
  useEffect(() => setOrigin(location.origin), []);
  const [mode, setMode] = useState<"prompt" | "mcp">("prompt");
  const prompt = `Set up a ${app} OAuth app for me so my AI agent can connect to ${app}. Follow this runbook step by step: ${origin}/api/guides/${slug}?format=md
Do the steps marked AGENT yourself. At steps marked HUMAN, stop and tell me exactly what to do, then continue. Finish with the "Connect your agent" step. Never ask me to paste the client secret into this chat.`;
  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-violet-900"><Bot className="h-4 w-4" />Let your AI agent do this setup</p>
        <div role="tablist" aria-label="How to hand it over" className="inline-flex rounded-lg bg-white p-1 text-xs ring-1 ring-violet-200">
          {([["prompt", "Copy a prompt"], ["mcp", "Use MCP"]] as const).map(([k, l]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`min-h-8 rounded-md px-2.5 font-medium ${mode === k ? "bg-violet-600 text-white" : "text-violet-800"}`}>{l}</button>
          ))}
        </div>
      </div>
      {mode === "prompt" ? (
        <>
          <p className="mt-2 text-sm text-neutral-700">Paste this into Claude, ChatGPT, Cursor or your own agent. It reads the runbook, does the agent steps and hands you the rest.</p>
          <CopyField value={prompt} multiline wrap />
        </>
      ) : (
        <>
          <p className="mt-2 text-sm text-neutral-700">Add OAuth Guides to your AI tool once. Then ask it: &quot;Set up a {app} OAuth app for my agent.&quot; It can also research apps that have no guide yet.</p>
          <CopyField value={`claude mcp add --transport http oauth-guides ${origin}/api/mcp`} />
          <Link href="/connect" className="mt-2 inline-flex min-h-8 items-center text-sm font-medium text-violet-800 hover:underline">Cursor, Claude Desktop and custom agents →</Link>
        </>
      )}
    </div>
  );
}
