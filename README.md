# OAuth Guides

Look up an app, get an honest guide to registering its OAuth app and getting it approved. Unknown app? An agent researches it live and generates a shareable guide.

## Run
```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```
No other keys: web research uses Anthropic's server-side web search tool.

## What it does
- **Library** (`data/guides/*.json`): GitHub, Slack, Google, LinkedIn, Notion, chosen to span easy / medium / hard.
- **Live generation** (`POST /api/generate`, streamed): agent searches, reads sources, emits a guide in a fixed schema (`lib/schema.ts`). Saved and shareable at `/guide/<slug>`.
- **Guide format**: difficulty, setup time, approval wait, steps (each marked agent / you), requirements, blockers with what to do, agent-vs-you handoff, what to do if blocked, uncertainties, sources.

## Key decisions
1. **Per-claim evidence tags** (Tested / Sourced / Unverified) instead of one confidence score. Developers can see exactly which statements to double-check.
2. **Evidence is enforced in code**, not by prompt alone (`enforceEvidence` in `lib/generate.ts`): a "sourced" claim is downgraded to "unverified" unless its URL was actually retrieved in that run; the agent can never claim "tested".
3. **Approval time is never invented.** If docs publish no number, the guide says "Not published".
4. **Handoff is explicit**: steps needing identity, legal pages, payments or review submissions are marked "You".

## Limitations (read these)
- **Library guides were source-checked, not tested.** On 2026-12-07 each cited page was re-read and claims corrected (see `VERIFICATION.md`: 10 of 27 claims needed correcting, 8 could not be verified). No provider setup flow has been run end to end, so nothing is tagged Tested. Setup-time figures are estimates.
- The agent does not create provider accounts or apps; it researches and plans only.
- Generated guides are stored on local disk (`.data/generated`). On Vercel this is ephemeral `/tmp`; use a database/KV for real persistence.
- Only 5 library apps, not 100.

## Agent bridge

AI agents can read the guides without scraping the UI:

- `GET /api/guides` lists the apps. `GET /api/guides/<app>` returns one guide as JSON (accepts `github`, `github.com`, and similar).
- `POST /api/mcp` is a minimal MCP server (HTTP, JSON-RPC) with `list_guides`, `lookup_guide` and `get_step`.
- `/llms.txt` describes both for agents.

Each step carries `who` (you / agent / either), a URL, and an evidence tag (tested / sourced / unverified), so an agent knows what it can drive and where a human has to act. Creating the app itself is not automated: account sign-in, Company Page admin and provider review need a person.
