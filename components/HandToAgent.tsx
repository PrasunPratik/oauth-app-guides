"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bot, Code2, Globe, Hand, Loader2, Play, Plug, Terminal, Zap } from "lucide-react";
import { CopyField } from "@/components/ConnectStep";
import { appMethod } from "@/lib/methods";
import AiToolPicker from "@/components/AiToolPicker";

const ICON = { api: Zap, cli: Terminal, browser: Globe, human: Hand };

// Way 2 (MCP) and way 3 (API) to let an agent do the setup, plus a demo agent that uses the same session API.
export default function HandToAgent({ app, slug }: { app: string; slug: string }) {
  const router = useRouter();
  const [origin, setOrigin] = useState("https://oauth-guides-two.vercel.app");
  // eslint-disable-next-line react-hooks/set-state-in-effect -- the site's own address is only known in the browser
  useEffect(() => setOrigin(location.origin), []);
  const [mode, setMode] = useState<"mcp" | "api" | "demo">("mcp");
  const [starting, setStarting] = useState(false);
  const m = appMethod(slug);
  const MIcon = ICON[m.method];
  const startDemo = async () => {
    // The demo runs in the browser: nothing is saved on the server, so it works on any server instance.
    setStarting(true);
    router.push(`/session/demo-${slug}`);
  };
  const tabs = [["mcp", "MCP", Plug], ["api", "API", Code2], ["demo", "Demo", Play]] as const;
  return (
    <div className="rounded-xl border border-violet-200 bg-violet-50/40 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex items-center gap-2 text-sm font-semibold text-violet-900"><Bot className="h-4 w-4" />Connect your agent to this setup</p>
        <div role="tablist" aria-label="How your agent connects" className="inline-flex rounded-lg bg-white p-1 text-xs ring-1 ring-violet-200">
          {tabs.map(([k, l, I]) => (
            <button key={k} role="tab" aria-selected={mode === k} onClick={() => setMode(k)} className={`inline-flex min-h-8 items-center gap-1 rounded-md px-2.5 font-medium ${mode === k ? "bg-violet-600 text-white" : "text-violet-800"}`}><I className="h-3.5 w-3.5" />{l}</button>
          ))}
        </div>
      </div>

      <p className="mt-3 flex items-start gap-2 text-sm text-neutral-700"><MIcon className="mt-0.5 h-4 w-4 shrink-0 text-violet-700" /><span><b className="font-semibold">How an agent does {app}:</b> {m.how}{m.humanOnce && <> <b className="font-semibold">You, once:</b> {m.humanOnce}</>}{m.source && <> <a href={m.source} target="_blank" rel="noreferrer" className="text-primary underline underline-offset-2">Source</a></>}</span></p>

      {mode === "mcp" && (
        <div className="mt-3">
          <p className="mb-3 text-sm text-neutral-700">Pick your AI tool and add it once. Then ask it: <i>&quot;Set up a {app} OAuth app for my agent.&quot;</i></p>
          <AiToolPicker app={app} compact />
        </div>
      )}
      {mode === "api" && (
        <div className="mt-3 space-y-2">
          <p className="text-sm text-neutral-700">For your own agent or script. Start a session, say what your agent can do:</p>
          <CopyField multiline wrap value={`curl -X POST ${origin}/api/sessions -H 'content-type: application/json' \\\n  -d '{"app":"${slug}","agent":"My agent","capabilities":["api","browser"]}'`} />
          <p className="text-sm text-neutral-700">Report each step. At a step for you, report <code className="font-mono text-xs">needs_you</code> and send the user the <code className="font-mono text-xs">watch</code> link:</p>
          <CopyField multiline wrap value={`curl -X POST ${origin}/api/sessions/<session>/steps/1 -H 'content-type: application/json' \\\n  -d '{"status":"done"}'`} />
        </div>
      )}
      {mode === "demo" && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <p className="min-w-0 flex-1 text-sm text-neutral-700">See how an AI agent sets up {app}: it does its steps and hands you yours.</p>
          <button onClick={startDemo} disabled={starting} className="inline-flex items-center gap-1.5 rounded-lg bg-violet-700 px-4 py-2 text-sm font-semibold text-white hover:bg-violet-800 disabled:opacity-60">{starting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}Start demo</button>
        </div>
      )}
    </div>
  );
}
