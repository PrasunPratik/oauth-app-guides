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
- **Library** (`data/guides/*.json`): 19 guides across Easy / Medium / Hard, including GitHub, Notion, Discord (easy); Slack, HubSpot, Dropbox, Microsoft, X, Salesforce and five Google apps (medium); LinkedIn, Gmail, Shopify, Zoom (hard). The 8 added last (HubSpot, Zoom, Salesforce, Microsoft, Dropbox, Shopify, X, Discord) are doc-sourced only: nothing in them is Tested, and Salesforce is entirely Unverified because its docs could not be fetched. Google is split per app because the review tier depends on the scopes (Gmail and Drive full access are restricted, Calendar, Contacts and YouTube are sensitive).
- **Live generation** (`POST /api/generate`, streamed): agent searches, reads sources, emits a guide in a fixed schema (`lib/schema.ts`). Saved and shareable at `/guide/<slug>`.
- **Guide format**: difficulty, setup time, approval wait, steps (each marked agent / you), requirements, blockers with what to do, agent-vs-you handoff, what to do if blocked, uncertainties, sources.

## Key decisions
1. **Per-claim evidence tags** (Tested / Sourced / Unverified) instead of one confidence score. Developers can see exactly which statements to double-check.
2. **Evidence is enforced in code**, not by prompt alone (`enforceEvidence` in `lib/generate.ts`): a "sourced" claim is downgraded to "unverified" unless its URL was actually retrieved in that run; the agent can never claim "tested".
3. **Approval time is never invented.** If docs publish no number, the guide says "Not published".
4. **Handoff is explicit**: steps needing identity, legal pages, payments or review submissions are marked "You".

## Limitations (read these)
- **Evidence differs per step.** Steps tagged Tested were run on a real logged-in account with a screenshot and a measured click-through time: GitHub steps 1-4, Notion 1-4, Slack 1-3, Google console steps, LinkedIn 1-2. Every flow was stopped before its final submit button, so **no app was created and no client secret or approval step was observed**. Those steps are Sourced (a provider doc was read) or Unverified. Details and doc corrections are in `VERIFICATION.md`.
- Setup times for people are estimates. Only the automated click-through times are measured.
- **Live generation is built but was not exercised here**: it needs `ANTHROPIC_API_KEY`, which was not available. Without a key the UI says generation is unavailable and points to the ready guides.
- The agent does not create provider accounts or apps; it researches and plans only.
- Generated guides are written to local disk (`.data/generated`). On Vercel that is ephemeral `/tmp`; use a database or KV for real persistence.
- 19 guides, not 100: the brief asks for a few varied apps plus the live flow.
- Google's pages do not state a scope tier for Sheets or Docs; the guide says so rather than guessing.

## Agent bridge

AI agents can read the guides without scraping the UI:

- `GET /api/guides` lists the apps. `GET /api/guides/<app>` returns one guide as JSON (accepts `github`, `github.com`, and similar).
- `POST /api/mcp` is a minimal MCP server (HTTP, JSON-RPC) with `list_guides`, `lookup_guide` and `get_step`.
- `/llms.txt` describes both for agents.

Each step carries `who` (you / agent / either), a URL, and an evidence tag (tested / sourced / unverified), so an agent knows what it can drive and where a human has to act. Creating the app itself is not automated: account sign-in, Company Page admin and provider review need a person.
