# OAuth Guides

Look up an app, get an honest guide to registering its OAuth app and getting it approved. Unknown app? A research agent investigates it live and generates a shareable guide.

**Live:** https://oauth-guides-two.vercel.app  ·  **For agents:** `/api/guides`, `/api/mcp`, `/llms.txt`

## For reviewers: where to look
1. **Open a guide** (e.g. `/guide/google-drive`): one step at a time, real screenshots with the click target highlighted, measured click-through time, wait after each step, who does it (agent or you), and a "How this guide was made" panel.
2. **Type an unfamiliar app** in the box on the home page. It works with no key: a quick-scan agent (no AI model) searches, opens the provider's own developer pages (following links to its OAuth, scopes and review pages), and keeps only sentences that match. Those are tagged Sourced and link to the page; anything it could not find is Unverified, and review and setup time show "Unknown" instead of a guess. It refuses names it cannot match to developer pages. Quick-scan guides are labelled as such on the cards and pages: they are a first pass, not an AI-written or hand-checked guide, and they skip the evidence-downgrade step (nothing is claimed that was not extracted from an opened page). With `ANTHROPIC_API_KEY` set it uses a Claude research agent instead, which writes the guide and then runs the downgrade rules in code (a claim whose cited page was not opened becomes Unverified) (offline-tested only, **not yet run against the real API**). Limits: 6 runs per IP per hour (per server instance), one at a time.
3. **Read `/verification`** ("How we tested"): what was run on real accounts, what was only sourced, what could not be verified, and the difficulty rubric.

## How agents were used
- **Real-browser walkthroughs** (`verification/`): an agent drove a real logged-in Chrome through GitHub, Notion, Slack, Google and LinkedIn, timed each click, took screenshots and stopped before the final submit. What it found corrected the docs in several places (see `VERIFICATION.md`).
- **Research agents** read official developer docs in parallel to write the 7 doc-sourced guides. They were instructed to cite only pages they fetched and never to mark anything Tested.
- **The live generator**: without a key, `lib/extractive.ts` (search, open pages, extract matching sentences, no model). With a key, `lib/generate.ts` (Claude search + page-fetch agent). The Claude path enforces the evidence rules in code. The keyless path only ever quotes opened pages. `npm run test:generate` tests that pipeline offline with a stubbed client (no key needed).
- **A tester agent** tried to break the UI and the JSON/MCP bridge over nine rounds; its findings were fixed or listed below.
- **Agent bridge:** other agents can read the same guides as JSON or over MCP, including which steps an agent can do and which need a human.

## The problem, as I understood it

A developer's users connect an app (Gmail, Slack, HubSpot) to an AI agent. Composio can supply a **managed OAuth app** for that, so the developer skips the provider's portal, redirect URIs and review. A developer needs their **own provider OAuth app** when they want their name on the consent screen (Composio's white-labeling only brands the Connect Link, not the provider's consent screen), need scopes outside Composio's approved set, need their own rate limits, or the toolkit has no managed app. ([Composio docs](https://docs.composio.dev/docs/authentication/custom-app-vs-managed-app), [custom auth configs](https://docs.composio.dev/docs/custom-auth-configs))

What that means for the product, from Composio's own managed-OAuth directory (687 OAuth toolkits, read 2026-12-07; 139 have a managed app, 548 need the developer's own):
- **Most apps have no fallback.** About 80% of OAuth toolkits require the developer to register an app, so a guide library cannot stop at the popular apps. That is why live generation for any app matters more than a large hand-written library.
- **The expensive part is review, not registration.** Registering is minutes. Provider review (Google sensitive and restricted scopes, Shopify, Zoom) is weeks with no published timeline. Composio's own docs say Google review "can take weeks" and advise submitting early. So each guide leads with difficulty, wait and blockers, and says what is Tested, Sourced or Unverified.
- **Guides need to say what changes by scope.** The same provider can be Easy or Hard depending on scopes, so Google has separate guides per app (Gmail and Drive full access are restricted, Calendar, Contacts and YouTube sensitive).
- **Agents can do the console navigation; people must do identity, legal pages, review submissions and secrets.** Every step is marked who does it.

Scope I chose: a few apps with very different difficulty, real click-through checks where I could, and a live generator for the rest, over 100 shallow guides.

## Run
```bash
npm install
cp .env.example .env.local   # add ANTHROPIC_API_KEY
npm run dev                  # http://localhost:3000
```
No other keys: web research uses Anthropic's server-side web search tool.

## What it does
- **Library** (`data/guides/*.json`): 18 guides across Easy / Medium / Hard, including GitHub, Notion, Discord (easy); Slack, HubSpot, Dropbox, Microsoft, X and five Google apps (medium); LinkedIn, Gmail, Shopify, Zoom (hard). The 7 added last (HubSpot, Zoom, Microsoft, Dropbox, Shopify, X, Discord) are doc-sourced only: nothing in them is Tested. Salesforce was researched but dropped: its official docs could not be fetched, so nothing could be sourced. Google is split per app because the review tier depends on the scopes (Gmail and Drive full access are restricted, Calendar, Contacts and YouTube are sensitive).
- **Live generation** (`POST /api/generate`, streamed): agent searches, reads sources, emits a guide in a fixed schema (`lib/schema.ts`). Saved and shareable at `/guide/<slug>`.
- **Composio tag**: each library guide says whether Composio already offers a managed OAuth app for that app or you must bring your own, taken from Composio's managed-OAuth list (read 2026-12-07). Microsoft is mixed (Outlook, Teams and OneDrive managed; Entra ID own) and so is the Google overview (Contacts is own).
- **Guide format**: difficulty, setup time, approval wait, steps (each marked agent / you), requirements, blockers with what to do, agent-vs-you handoff, what to do if blocked, uncertainties, sources.

## Key decisions
1. **Per-claim evidence tags** (Tested / Sourced / Unverified) instead of one confidence score. Developers can see exactly which statements to double-check.
2. **Evidence is enforced in code**, not by prompt alone. On the Claude path that is `enforceEvidence` in `lib/generate.ts`; the keyless path only quotes pages it opened, so it needs no downgrade step: a "sourced" claim is downgraded to "unverified" unless its URL was actually retrieved in that run; the agent can never claim "tested".
3. **Approval time is never invented.** If docs publish no number, the guide says "Not published".
4. **Handoff is explicit**: steps needing identity, legal pages, payments or review submissions are marked "You".

## Limitations (read these)
- **Evidence differs per step.** Steps tagged Tested were run on a real logged-in account with a screenshot and a measured click-through time: GitHub steps 1-4, Notion 1-4, Slack 1-3, Google console steps, LinkedIn 1-2. Every flow was stopped before its final submit button, so **no app was created and no client secret or approval step was observed**. Those steps are Sourced (a provider doc was read) or Unverified. Details and doc corrections are in `VERIFICATION.md`.
- Setup times for people are estimates. Only the automated click-through times are measured.
- **Live generation:** the keyless quick-scan path was run live on Asana, Calendly, Zendesk, Typeform, Mailchimp, Airtable and Intercom (guides produced, not kept in the library), failed for Xero, Webflow and sometimes Pipedrive (its search or the provider's site did not return readable pages), and rejects junk input. Its sentences are picked by keyword, so a step can be loosely related; each is tagged with the page it came from. It searches with Brave's HTML results (DuckDuckGo as fallback); if both block the server it falls back to guessing the provider's developer hosts, which finds less. It is deliberately shallow, can pick a loosely related sentence, and says so on every page it makes. The Claude-powered path needs `ANTHROPIC_API_KEY` and has only been tested offline with a stubbed client.
- The agent does not create provider accounts or apps; it researches and plans only.
- Generated guides are stored in **Vercel Blob** when `BLOB_READ_WRITE_TOKEN` is set (durable, so share links keep working). Without it they go to local disk (`.data/generated`), which is ephemeral on Vercel.
- 18 guides, not 100: the brief asks for a few varied apps plus the live flow.
- Google's pages do not state a scope tier for Sheets or Docs; the guide says so rather than guessing.

## Illustrative mockups
Steps that have no real screenshot show a grey wireframe of where the action happens, with the click target outlined and an **"Illustrative mockup, not a real screenshot"** badge. They contain no invented provider text, data or branding, and they do not change a step's evidence tag: only steps with a real screenshot from a real run are Tested.

## Simulated agent run (prototype)
Each guide page has **Watch an agent attempt this setup**. It replays that guide's own steps as an agent run: the agent does the steps marked Agent, then pauses at each step marked You and waits for you to continue, and it stops before the final submit. It is **a simulation, labelled as such on the page**: nothing is executed, no provider account is touched, and nothing is created. Real execution is not built; it shows where the handoff would happen.

## Assistant
The **Assistant** button (bottom right of every page) does tasks inside this app from a plain-language request: open a guide or a step ("open step 3 of Google Drive"), compare apps, filter by difficulty, review or Composio status ("which apps need no review?"), answer what an agent can do and give the Composio redirect URI, or start a live scan of a new app ("scan Pipedrive"). It is rule-based (`lib/assistant.ts`, `POST /api/assistant`), needs no key and calls no model. It never touches provider accounts or consoles.

## Agent bridge

AI agents can read the guides without scraping the UI:

- `GET /api/guides` lists the apps. `GET /api/guides/<app>` returns one guide as JSON (accepts `github`, `github.com`, and similar).
- `POST /api/mcp` is a minimal MCP server (HTTP, JSON-RPC) with `list_guides`, `lookup_guide` and `get_step`.
- `/llms.txt` describes both for agents.

Each step carries `who` (you / agent / either), a URL, and an evidence tag (tested / sourced / unverified), so an agent knows what it can drive and where a human has to act. Creating the app itself is not automated: account sign-in, Company Page admin and provider review need a person.
