# PRD: OAuth App Setup Guides

*Living document. Last updated: 2026-12-07.*

## 1. Problem
A developer building an AI agent wants their users to connect apps (Gmail, Slack, Shopify…). First they often have to **register an OAuth app with each provider and get it approved**. Today they dig through scattered docs and email providers, and they can't tell:
- whether setup takes **an hour or weeks**
- **how much work** it is
- **what could block approval**

## 2. Who it's for
| User | Needs |
|---|---|
| **Developer / agent builder** | Know where to start, what's next, how long it takes, and what to do when stuck |
| **No-code agent builder** (n8n, Zapier, Make) | The same, in plain words: the agent does the technical parts, they only get "your turn" steps |
| **Their AI agent** (Claude Code, Cursor, or a custom agent) | Do the steps it can, hand the rest to a person, never see the secret |

## 3. Goal
Look up any app and, in under a minute, get a guide you can **follow and share**, then **finish the setup** yourself or with your agent.

## 4. What we built
| # | Feature | Status |
|---|---|---|
| 1 | **Guide library**: varied apps from easy to hard (goal 100, demo set) | ✅ 18 checked + 90 generated |
| 2 | **Live generation**: type any app name or website, get a guide in real time | ⚠️ Live site uses the keyword scanner (~15 s). The Claude research agent needs an API key and hasn't run on the real API yet |
| 3 | **At a glance**: difficulty, setup time, approval wait, blockers | ✅ |
| 4 | **Steps**: one at a time, each marked Agent or You, with "Stuck?" help | ✅ |
| 5 | **Honesty tags** on every claim: Tested / Sourced / Unverified | ✅ |
| 6 | **Three ways to do it**: Manual, MCP, API (section 5) | ✅ |
| 7 | **Live setup session**: progress you can watch, handover link for your turns | ✅ |
| 8 | **Keys straight to Composio**: only the `ac_…` ID comes back | ✅ Demo ID without a Composio key. Real call not yet run on a real account |

## 5. User flow
```mermaid
flowchart LR
  A[Search an app] --> B{In library?}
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
```

| Way | Who does the work | How it connects |
|---|---|---|
| **1. Manual** | You, on the guide page | Nothing to connect |
| **2. MCP** | Claude Code, Cursor, Claude Desktop, SDK agents | `claude mcp add … /api/mcp`, then "set up Slack for my agent" |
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
| `npm run test:flows`: complete flow, every library app × 3 ways (person steps done in a real browser) | ✅ 54 / 54 pass |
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
6. **Demo parts are labelled "Demo"** (demo agent, demo `ac_…` ID, consent screen).

## 9. Out of scope
- Creating provider accounts or submitting reviews for the developer
- Storing anyone's client secrets

## 10. Gaps and next steps
| Priority | Item |
|---|---|
| P0 | Add an Anthropic API key so live generation uses the Claude research agent |
| P0 | Run the Composio keys call once with a real Composio key (REST body for your own OAuth app isn't fully documented) |
| P1 | Real Slack / GitHub API creation inside the session (today the agent reports it; we don't call the provider) |
| P1 | Create real test apps on GitHub and Notion through to client ID, and mark those steps Tested |
| P2 | Session links are unguessable but public: add sign-in for teams |
| P2 | Re-check the 90 generated guides (one wrong-product match: Harvest) |

## 11. Change log
| Date | Change |
|---|---|
| 2026-12-07 | First version: current state, proposed flow, gaps |
| 2026-12-07 | Built the guide flow: path picker, "Stuck?" help, "Ready to connect" check |
| 2026-12-07 | Three ways (Manual, MCP, API), live setup sessions, per-provider agent methods, keys to Composio, `test:flows` tester (54/54) |
