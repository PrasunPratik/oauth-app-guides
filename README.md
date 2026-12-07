# OG (OAuth Guide)

One place to create and get approval for any OAuth app, by hand or with your AI agent, knowing upfront how long it takes and what can block you. Unknown app? A research agent investigates it live and generates a shareable guide.

**Live:** https://oauth-guides-two.vercel.app  ·  **For agents:** `/api/guides`, `/api/mcp`, `/llms.txt`

## For reviewers: where to look
1. **Sign in** (any button; sign-in is simulated in this prototype). OG is a company tool, so every page needs sign-in. A shared guide link asks you to sign in, then opens that guide.
2. **Dashboard** (`/`): every OAuth app you started, across platforms, with its status (Needs you, Agent working, Waiting for approval, Done) and a Continue button.
3. **Guides** (`/guides`): search any app or pick one. A guide shows difficulty, setup time and approval wait, then 3–4 short stages (Create the app → Set permissions → Get keys and connect → Get approved). Each step has a picture of where to click, ⚠ where it can block you, and "I'm stuck" for why and what to try. Type an unfamiliar app to generate a guide live (details below).
4. **AI tools** (`/ai-tools`): pick Claude Code, Claude, Cursor, ChatGPT, Antigravity or your own agent, connect it in 3 steps, see it in Connected tools. "My agent does it" on a guide starts a live setup session.
5. **Account** (`/account`): profile, team, the Composio connection keys go to, sign out.
6. **What was tested** is in this README (Limitations), `VERIFICATION.md` and `PRD.md` section 7. It is written for reviewers, so it is not a page in the product.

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
- **Library: 110 apps.** 18 checked guides (`data/guides/*.json`) plus 92 generated by the agent from each provider's own docs (`data/generated/*.json`, shipped with the app). Browse by category, difficulty or name; filters run in the browser. Checked guides: 18 guides across Easy / Medium / Hard, including GitHub, Notion, Discord (easy); Slack, HubSpot, Dropbox, Microsoft, X and five Google apps (medium); LinkedIn, Gmail, Shopify, Zoom (hard). The 7 added last (HubSpot, Zoom, Microsoft, Dropbox, Shopify, X, Discord) are doc-sourced only: nothing in them is Tested. Salesforce was dropped from the checked set because its docs could not be fetched at the time; it now has an agent-generated guide. Google is split per app because the review tier depends on the scopes (Gmail and Drive full access are restricted, Calendar, Contacts and YouTube are sensitive).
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
- **Live generation:** on 2026-12-07 the keyless quick-scan path was run on 53 apps it had no guide for (Asana, Azure DevOps, Box, Xero, Webflow, Pipedrive, Spotify, Twitch, Reddit, Facebook, Instagram, WhatsApp, Salesforce, QuickBooks, Stripe, Figma, Miro, Jira, Confluence, Okta, GitLab, Pinterest, DocuSign, Zoho and others). 50 produced a guide from the provider's own docs; 3 failed honestly (Eventbrite, TikTok, Freshdesk: docs unreadable or not found) and the page asks for the docs address instead of guessing. Ambiguous names can pick the wrong product (Harvest matched Greenhouse's Harvest API). Only the provider's own sites count as sources: its domain, its parent's developer site (QuickBooks on developer.intuit.com, Trello on developer.atlassian.com), or a product path on a big platform's docs (learn.microsoft.com/azure/devops). Docs built with JavaScript are read through a public page renderer (r.jina.ai, free, no key; only the public docs URL is sent). Names of products registered on a parent platform (Azure, Outlook, Teams, Twitter, Google Workspace) open the parent's ready guide. Setup time on these guides is a labelled estimate for a typical self-serve registration; sentences are picked by keyword, so a step can be loosely related. The Claude-powered path needs `ANTHROPIC_API_KEY` and has only been tested offline with a stubbed client.
- The agent does not create provider accounts or apps; it researches and plans only.
- **No dead ends:** if the agent cannot read an app's docs (or the hourly research limit is reached), the developer still gets a complete guide built from the standard OAuth setup with typical times. It is labelled "Standard setup guide", every step is Unverified, and it is not listed in the library.
- No database or storage service. The 92 agent-made guides ship inside the app, so they never expire. A guide someone makes live is kept on the server's temporary disk; if its share link is opened after that copy is gone, the app researches the app again and shows the guide (about 40 s).
- **Known gap:** a real AI tool or agent connecting over MCP or the API works locally, but on Vercel its progress can land on a different server instance and be lost. Fix: a small shared store (e.g. Upstash Redis free tier). The in-browser demo and the manual flow are not affected.
- Google's pages do not state a scope tier for Sheets or Docs; the guide says so rather than guessing.

## Illustrative mockups
Steps that have no real screenshot show a grey wireframe of where the action happens, with the click target outlined and an **"Example layout"** badge. They contain no invented provider text, data or branding, and they do not change a step's evidence tag: only steps with a real screenshot from a real run are Tested.

## Three ways to set up an app
| Way | Who does the work | How |
|---|---|---|
| **1. Manual** | You, on the guide page | Pick **Do it myself**, follow the steps, "Stuck?" help on each |
| **2. MCP** | Claude Code, Cursor, Claude Desktop, SDK agents | `claude mcp add --transport http oauth-guides <site>/api/mcp`, then ask "set up Slack for my agent" |
| **3. API** | Your own agent or script | `POST /api/sessions` (below) |

Ways 2 and 3 start a **setup session**: the agent says what it can do (`api`, `browser`, `shell`) and gets a plan that fits. Each step says how: ⚡ provider API (Slack manifest, GitHub App manifest), ⌨️ command line (Microsoft `az ad app create`), 🖥 browser, or ✋ you. Sign-in, final create/submit, secrets, terms, verification and review always go to the person. The agent reports each step; you watch at `/session/<id>` and finish your turns there. Keys go straight to Composio (`POST /api/sessions/<id>/keys`); only the `ac_…` ID comes back, and the secret is never stored. Without a Composio key you get a labelled demo ID. The real Composio call has **not** been run against a real account yet. A **Demo agent** on each guide runs a session through the same API without touching any account.

```bash
curl -X POST <site>/api/sessions -H 'content-type: application/json' -d '{"app":"slack","agent":"My agent","capabilities":["api"]}'
curl -X POST <site>/api/sessions/<id>/steps/2 -H 'content-type: application/json' -d '{"status":"done"}'
curl <site>/api/sessions/<id>
```

## Tester
`npm run test:flows` runs the **complete** flow for every library app by all three ways (person steps are done in a real Chrome on the session page) and checks the secret never comes back. Options: `--apps github,gmail`, `--new "Wix,Calendly"` (generate live first), `--ways mcp,api`, `BASE=<site>`. The manual way signs in, follows each guide's stages to "Setup complete" and checks the app appears on the dashboard. See `PRD.md` for the product summary.

## Assistant
The **Assistant** button (bottom right of every page) does tasks inside this app from a plain-language request: open a guide or a step ("open step 3 of Google Drive"), compare apps, filter by difficulty, review or Composio status ("which apps need no review?"), answer what an agent can do and give the Composio redirect URI, or start a live scan of a new app ("scan Pipedrive"). It is rule-based (`lib/assistant.ts`, `POST /api/assistant`), needs no key and calls no model. It never touches provider accounts or consoles.

## Agent bridge

AI agents can read the guides without scraping the UI:

- `GET /api/guides` lists the apps. `GET /api/guides/<app>` returns one guide as JSON (accepts `github`, `github.com`, and similar).
- **AI tools** (`/ai-tools`): add the MCP server to Claude Code, Claude, Cursor, ChatGPT or Antigravity, or call it from your own agent.
- `POST /api/mcp` is a stateless MCP server (Streamable HTTP) with `start_setup`, `report_step`, `get_session`, `save_keys`, `search_guides`, `get_guide` (researches new apps live), `get_step` and `connect_agent`. Tested with the official MCP client SDK.
- `GET /api/guides/<app>?format=md` returns a guide as an agent runbook: every step marked AGENT or HUMAN, ending with how to connect the agent.
- Every guide ends with a **Connect your agent** step: the redirect URI (Composio's documented callback, or your own), where the client ID and secret go, and a simulated consent screen that ends in "Setup complete". The simulation is labelled Demo; it uses no account, credential or token.
- `/llms.txt` describes all of this for agents.

Each step carries `who` (you / agent / either), a URL, and an evidence tag (tested / sourced / unverified), so an agent knows what it can drive and where a human has to act. Creating the app itself is not automated: account sign-in, Company Page admin and provider review need a person.
