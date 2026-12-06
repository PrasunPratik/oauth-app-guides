// Offline test of the generator pipeline with a stubbed Anthropic client (no API key needed).
// Run: npx tsx scripts/test-generate.mts
import { generateGuide } from "../lib/generate";

const guideJson = {
  app: "Acme", website: "acme.dev", category: "Test", summary: "s", headline: "Self-serve", quick: { setup: "~10 min", wait: "None", review: "None" },
  difficulty: "easy", difficultyWhy: "w", timeEstimate: { setup: "10 min", approval: "None", approvalEvidence: "sourced" }, needsApproval: false,
  steps: [{ title: "Create app", caption: "Click Create", detail: "d", who: "you", activeTime: "2 min", waitAfter: "Instant" }],
  requirements: [
    { text: "uses a page we read", evidence: "sourced", source: "https://acme.dev/docs/oauth" },
    { text: "cites a page never retrieved", evidence: "sourced", source: "https://made-up.example/x" },
    { text: "claims tested", evidence: "tested" },
    { text: "found in search but never opened", evidence: "sourced", source: "https://acme.dev/blog/only-in-search" },
  ],
  blockers: [], agentCan: [], youMust: [], ifBlocked: "x", uncertain: [], sources: [{ title: "docs", url: "https://acme.dev/docs/oauth" }, { title: "fake", url: "https://made-up.example/x" }],
};

function fakeClient(turns: any[]) {
  let i = 0;
  return {
    messages: {
      stream() {
        const turn = turns[i++];
        let cb: (b: any) => void = () => {};
        return {
          on(ev: string, f: any) { if (ev === "contentBlock") cb = f; return this; },
          async finalMessage() { for (const b of turn.blocks) cb(b); return { content: turn.content, stop_reason: turn.stop }; },
        };
      },
    },
  } as any;
}

const events: any[] = [];
const turns = [
  { blocks: [{ type: "server_tool_use", name: "web_search", input: { query: "acme oauth app" } }], content: [{ type: "text", text: "" }], stop: "pause_turn" },
  {
    blocks: [
      { type: "web_search_tool_result", content: [{ type: "web_search_result", url: "https://acme.dev/docs/oauth", title: "OAuth docs" }, { type: "web_search_result", url: "https://acme.dev/blog/only-in-search", title: "Blog" }] },
      { type: "web_fetch_tool_result", content: { type: "web_fetch_result", url: "https://acme.dev/docs/oauth", content: { title: "OAuth docs" } } },
    ],
    content: [{ type: "text", text: "Here you go:\n" + JSON.stringify(guideJson) }], stop: "end_turn",
  },
];

const ok = (c: boolean, m: string) => { console.log(c ? "PASS" : "FAIL", m); if (!c) process.exitCode = 1; };
const g = await generateGuide("acme", (e) => events.push(e), fakeClient(turns));
ok(g.slug === "acme", "slug");
ok(g.requirements[0].evidence === "sourced", "retrieved source stays sourced");
ok(g.requirements[1].evidence === "unverified", "never-retrieved source is downgraded");
ok(g.requirements[2].evidence === "unverified", "agent can never claim tested");
ok(g.requirements[3].evidence === "unverified", "search hit that was never opened is not Sourced")
ok(g.sources.length === 1 && g.sources[0].url.includes("acme.dev"), "fake source removed");
ok(g.meta.trace?.downgraded === 3 && g.meta.trace.searches[0] === "acme oauth app" && g.meta.trace.fetchedPages === 1, "trace recorded");
ok(g.uncertain.some((u) => /downgraded/.test(u)), "downgrade noted in uncertain");
ok(events.some((e) => e.type === "search") && events.some((e) => e.type === "source"), "events emitted");

try { await generateGuide("acme", () => {}, fakeClient([{ blocks: [], content: [{ type: "text", text: "no json" }], stop: "end_turn" }])); ok(false, "no-json throws"); }
catch (e) { ok(/did not return a guide/.test((e as Error).message), "no-json gives a friendly error"); }
