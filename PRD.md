# PRD: OG (OAuth Guide)

*Living document. Last updated: 2026-12-07.*

## 1. Problem
A developer building an AI agent wants their users to connect an app. Before they can launch, they may need to create an OAuth app with the provider and get it approved.

Today, developers piece together documentation, work through unfamiliar setup flows, and email providers to understand the requirements. It can be hard to tell:
- whether setup will take an hour or involve weeks of waiting
- how much work is needed
- what might block approval

## 2. Who it's for
Developers and agent builders who need their users to connect an app that supports OAuth.

| Who | Why they use OG |
|---|---|
| **Agent developer** (main user, e.g. a Composio customer) | Must create and get approval for an OAuth app before the agent can launch |
| **AI tools and custom agents** (Claude, Cursor, ChatGPT, own agent) | Connect over MCP or the API, do the steps an agent can do, hand the rest to the person |
| **Founders and product managers** | Check effort and approval wait before committing to an integration |
| **Less technical builders** | Follow the checklist by hand, no code until the keys go to Composio |
| **Composio team** (support, solutions) | Send a customer a guide link instead of explaining setup again |

Not for: the agent's end users (they only see "Allow"), or apps where Composio's managed connection is enough.

## Why OG is needed
- **Every provider is different**: own console, scopes and review rules, spread across scattered docs.
- **Time is unknown**: GitHub takes ~5 min with no review; YouTube (Google) needs review with days to weeks of waiting; LinkedIn needs product approval.
- **Blockers show up late**: privacy policy, verified domain, demo video, admin approval, security audit.

**Positioning:** One place to create and get approval for any OAuth app, by hand or with your AI agent, knowing upfront how long it takes and what can block you. Three ways: Manual, MCP (your AI tool), API (your own agent). It finishes in Composio.
OG does **not** manage apps after creation (they live in the provider console, keys in Composio). A "My apps" page (status: done / waiting for approval / stuck, with a continue link) is proposed, not decided.

## Flow notes (from the product owner)
*Running notes while the flow was worked out. ✅ = decided and built.*

| # | Note | State |
|---|---|---|
| 1 | Product name is **OG** (OAuth Guide) | ✅ |
| 2 | Why use OG and not the provider's own docs: the provider explains only its own console; OG gives time incl. approval wait, blockers up front, one format for every app, and lets your agent do the clicks. OG is the map, the provider's site is the road | ✅ |
| 3 | Library of guides (goal 100, demo 21) plus any app generated live, so no app is left out | ✅ |
| 4 | Manual: follow the checklist; each step links to the right provider page; user clicks there and marks done | ✅ |
| 5 | AI tool (MCP) and own agent (API): agent does its steps; the person only logs in, accepts terms, pastes keys (on OG's page, never in chat) and submits review | ✅ |
| 6 | The user does not need to figure anything out alone. OG cannot shorten the provider's approval wait, but shows it up front | ✅ |
| 7 | User logs in to OG, then sees a **dashboard** to manage the OAuth apps they created across platforms: status of each, and the action needed now | ✅ |
| 8 | **Login is required**: OG is a company tool (part of Composio), so everything sits behind login. (Replaces the earlier "guides open without login" proposal.) In the prototype, login is simulated | ✅ |
| 9 | Dashboard statuses: Needs you / Agent working / Waiting for approval / Done, each with Continue | ✅ |
| 10 | **Sharing**: every guide has a Share option. Whoever receives the link logs in (or signs up), then lands straight on that guide | ✅ |
| 10a | Sign-up is one click (Google or GitHub), and after it the person goes straight to the shared guide, never to an empty dashboard | ✅ |
| 11 | Manual path: every step shows a **picture of where to click**, visible by default | ✅ |
| 12 | The process must not look long or difficult: too many visible steps makes users drop off. Show few steps at a time | ✅ |
| 14 | **Left sidebar** with a separate **AI tools** item to connect AI tools over MCP. Page: 1. Choose your AI tool (logo tiles) → 2. Connect it (3 steps + copy box) → Connected tools table with Remove. Plus a floating "Connect MCP" pill with stacked logos on the dashboard | ✅ |
| 15 | Sidebar: Dashboard (my apps) · Guides (library + search) · AI tools · Account at the bottom. **No "How we tested" page in the product.** "Be clear about what you tested, what sources support, what remains uncertain" is for us, the submitters, so it lives in this PRD / the submission (section 7) | ✅ |
| 16 | **Account and settings** section where the user manages their account and settings | ✅ |
| 17 | Account contents: Profile (name, email, company) · Team (invite teammates) · Composio connection (where keys go) · Sign out. Opened from the bottom of the sidebar | ✅ |
| 18 | **Creating the OAuth app is usually instant** (e.g. YouTube in Google Cloud). Approval only matters later, to go public or use certain scopes. Every guide shows these separately: Create the app · Works right away for · Approval (only if…), researched from official docs (RESEARCH-TIMING.md) | ✅ |
| 13 | Steps grouped into 3–4 stages (Create the app → Set permissions → Get keys and connect → Get approved), at most 5 steps each; only the current stage is open | ✅ |

## 3. Goal and what a developer must be able to answer
From the brief: help developers understand the path and make progress on it. They look up an app, get a guide they can use and share, and know what to do next. The target is a library of ready-to-use guides for 100 OAuth apps, plus live generation: submit an app's name or website and an agent investigates it and builds a shareable guide in real time, including apps outside the library. This take-home demonstrates a varied set of apps and the live generation flow.

| Question from the brief | Where the product answers it |
|---|---|
| Where do I start, and what do I do next? | 3–4 short stages per guide; the current step opens with one line, a picture of where to click and one button. The dashboard shows the next action for every app |
| How easy or difficult is it to get my OAuth app ready? | Difficulty badge with its reason, at the top of every guide |
| How much time and effort, including any wait for approval? | Your setup time, approval wait and provider review, at the top of every guide |
| What requirements and nuances could affect my setup? | ⚠ on the step it affects; requirements, blockers and scope tiers in "More about this guide" |
| What can an agent do for me, and where do I take over? | "My agent does it" marks every step Agent or You; AI tools connect over MCP or the API and hand your steps back |
| How do I proceed when I hit a blocker? | ⚠ on the step that can block you; "I'm stuck" shows Why and Try |
| What was tested, what do sources support, what remains uncertain? | For reviewers: section 7 of this PRD, README and VERIFICATION.md. In the product, a small Tested / Sourced / Unverified tag on each step |

## 4. What we built (prototype)
| # | Feature | Status |
|---|---|---|
| 1 | **Guide library**: varied apps from easy to hard (goal 100, demo set) | ✅ 18 checked + 90 generated |
| 2 | **Live generation**: type any app name or website, get a guide in about 15 seconds | ✅ |
| 3 | **At a glance**: difficulty, setup time, approval wait, blockers | ✅ |
| 4 | **Steps**: one at a time, each marked Agent or You, with "Stuck?" help | ✅ |
| 5 | **Honesty tags** on every claim: Tested / Sourced / Unverified | ✅ |
| 6 | **Three ways to do it**: Manual, MCP, API (section 5) | ✅ |
| 7 | **Live setup session**: progress you can watch, handover link for your turns | ✅ |
| 8 | **Keys to Composio**: only the `ac_…` ID comes back | ✅ |
| 9 | **Sign-in** (company tool): one click; shared links open the guide after sign-in | ✅ |
| 10 | **Dashboard**: every app you started, with status and next action | ✅ |
| 11 | **AI tools** page: logo picker, 3-step connect, Connected tools | ✅ |
| 12 | **Account**: profile, team, Composio connection, sign out | ✅ |

This is a prototype: agent runs, saving keys and the consent screen are simulated so every flow reaches its finish. Guide content and its tags are real.

## 5. User flow
```mermaid
flowchart LR
  S[Sign in] --> DB[Dashboard: my apps + status]
  DB --> A[Search an app]
  A --> B{In library?}
  B -- Yes --> D[Guide: at a glance]
  B -- No --> C[Agent researches live] --> D
  D --> M[1. Manual]
  D --> P[2. MCP]
  D --> Q[3. API]
  M --> E[Steps, Stuck? help]
  P --> L[Live session]
  Q --> L
  L -- your turn --> Y[Person finishes it on the link] --> L
  E --> K[Keys to Composio]
  L --> K
  K --> H[Users click Allow ✅]
  H --> DB
```

| Way | Who does the work | How it connects |
|---|---|---|
| **1. Manual** | You, on the guide page | Nothing to connect |
| **2. MCP** | Claude Code, Claude, Cursor, ChatGPT, Antigravity | AI tools page: pick the tool, 3 steps, then "set up Slack for my agent" |
| **3. API** | Your own custom agent or script | `POST /api/sessions` and friends |

## 6. How an agent can create the app (researched per provider)
| How | Apps | Person still does |
|---|---|---|
| ⚡ **API** | Slack (`apps.manifest.create`), GitHub (App manifest) | Slack: config token once. GitHub: one Create click |
| ⌨️ **Command line** | Microsoft (`az ad app create`) | `az login` once |
| 🖥 **Browser** | Google (no API for normal clients), Notion, Zoom, most others | Sign-in, final create, verification |
| ✋ **Person only** | Every app | Identity, terms, secrets, review submission, demo video |

**Rule (in code):** an agent may do navigation and form-filling. Sign-in, final create/submit, secrets, terms, payment, admin approval, domain and review always go to the person.

## 7. How we know it works
| Check | Result |
|---|---|
| `npm run test:flows`: signed in, complete flow, every library app × 3 ways (person steps done in a real browser; manual way also checks the dashboard) | ✅ 54 / 54 pass |
| Same, on 2 apps not in the library, generated live (Wix, Calendly) | ✅ 6 / 6 pass |
| Secret never returned by any API response, never stored | ✅ checked in every run |
| Desktop + mobile sweep: no console errors, no sideways scroll, no unlabelled buttons | ✅ |
| Production build | ✅ |

## 8. Key decisions
1. **Depth over count**: a few apps done well plus live generation.
2. **Never invent approval times.** If the provider doesn't publish one, say "Not published".
3. **Evidence enforced in code**: a claim citing a page that wasn't opened becomes Unverified.
4. **The plan fits the agent**: it says what it can do (API, browser, shell) and gets only steps it can really do.
5. **Secrets never pass through chat**: keys go to Composio from the session page or a provider API response.
6. **Prototype first**: integrations are simulated so every flow looks and feels complete; one note on the How we tested page says so.

## 9. Out of scope
- Creating provider accounts or submitting reviews for the developer
- Storing anyone's client secrets

## 10. Next steps (after the prototype)
| Priority | Item |
|---|---|
| P0 | Connect the real integrations: Claude research agent, Composio auth configs, Slack and GitHub creation APIs |
| P1 | Run real test apps on GitHub and Notion to client ID, and mark those steps Tested |
| P1 | Grow the library toward 100 checked guides |
| P2 | Team sign-in for setup sessions |

## 11. Change log
| Date | Change |
|---|---|
| 2026-12-07 | First version: current state, proposed flow, gaps |
| 2026-12-07 | Built the guide flow: path picker, "Stuck?" help, "Ready to connect" check |
| 2026-12-07 | Framed as a prototype: simulated flows look complete, next steps instead of gaps |
| 2026-12-07 | Problem, users and goal rewritten to match the brief word for word; added the questions a developer must be able to answer |
| 2026-12-07 | Three ways (Manual, MCP, API), live setup sessions, per-provider agent methods, keys to Composio, `test:flows` tester (54/54) |
| 2026-12-07 | Simplified: homepage = one line, search, popular apps, 4-step "How it works", plain app grid. Guide = 3 numbers + one checklist; details folded. Connect page = AI tool picker with logos that shows Connected. Tester 18/18 |
| 2026-12-07 | Named the product OG; added who it's for (by role), why it's needed, and positioning. "My apps" page proposed |
| 2026-12-07 | Built the agreed flow: sign-in, sidebar (Dashboard · Guides · AI tools · Account), dashboard with 4 statuses, guides in 3–4 stages with pictures shown, AI tools page, account page; How we tested page removed |
| 2026-12-07 | Guides page "How it works": removed the "Get unstuck" card; now 4 cards (Pick an app · Know the time · Do the steps · Done) |
| 2026-12-07 | All 18 guides re-timed from official docs: creating the app is instant everywhere; approval shown separately. A–Z filter, shorter How it works. Deployed to the same Vercel project; live test 18/18 |
| 2026-12-07 | YouTube guide rebuilt to the real flow (8 steps, ~20 min, no approval; test-user step and warning-screen help added; verification steps moved to "only if over 100 people"). Category filter back as a dropdown. Warnings can be pinned to a step |
| 2026-12-07 | Storage removed: the free Vercel Blob store was suspended, so the 92 agent-made guides now ship inside the app (data/generated) and the store was deleted. A shared link to a guide made live later is re-researched on open. Demo runs in the browser (tab renamed Demo / Start demo). Sidebar can be hidden. How it works ends at "Use it in your workflow". Known gap: real MCP/API agent sessions need a shared store on Vercel (they work locally). | ✅ |
