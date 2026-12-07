# Verification log — 2026-12-07

Method: for each seed guide, an agent re-read the cited official pages and checked each claim. Outcomes: **Confirmed**, **Corrected** (guide changed), **Could not verify** (kept as Unverified or removed). This was a documentation check only. **No provider setup flow was executed**, so nothing is tagged Tested.

Totals across 27 claims checked: 8 confirmed (some with refinement), 10 corrected, 1 partly confirmed, 8 could not verify.

## Corrections that matter most
| App | Seed claim | What the source says | Action |
|---|---|---|---|
| GitHub | OAuth apps allow one callback URL | Up to 10 callback URLs | Corrected |
| Google | Refresh tokens expire in 7 days in Testing | The "7 days" on the pages is brand-verification validity, a different thing; Testing limits not stated there | Downgraded to Unverified, flagged |
| Google | Verification needed past 100 users | Trigger is scope category (sensitive/restricted) | Corrected |
| Google | Restricted scopes always need a security assessment | Only if data is stored/transmitted on servers or third-party servers; yearly reassessment | Corrected |
| Google | "No published timeframe" | Pages give estimates: brand 2-3 business days, sensitive up to ~10 days, restricted several weeks | Corrected |
| Slack | Stricter rate limits for non-Marketplace apps | No such limit documented; all plans share tiers per method | **Removed** |
| Slack | Marketplace review has no published duration | Preliminary up to 10 business days, functional up to 10 weeks (new); needs 10+ active workspaces | Corrected |
| Slack | Docs at api.slack.com | Redirects to docs.slack.dev | Sources updated |
| Notion | Integrations at notion.so/profile/integrations, "Public" type, "Secrets tab" | Portal is app.notion.com/developers/connections; scope is Any workspace vs selected; secrets in Configuration tab | Corrected |
| LinkedIn | "Marketing Developer Platform" | Pages say Advertising API / Marketing API Program | Reworded |

## Per-claim results
| App | Claim | Result |
|---|---|---|
| GitHub | Developer settings path | Corrected: personal path confirmed; org path not shown |
| GitHub | Fields: name, homepage URL, callback URL | Corrected: description optional, callback URLs up to 10 |
| GitHub | Org restrictions and owner approval | Confirmed (restrictions are opt-in; owners approve/deny requests) |
| GitHub | No GitHub review step | Could not verify (supported by absence, not stated) |
| GitHub | Client secret generated and shown once | Could not verify on pages read |
| GitHub | Extra found: new OAuth apps only support expiring tokens from Jan 5, 2027; 100 apps per owner | Added, sourced |
| Slack | Create app flow | Corrected: "Create New App", "Pick features" |
| Slack | HTTPS redirect URLs | Confirmed |
| Slack | Activate public distribution after checklist | Confirmed; OAuth flow also needed |
| Slack | Workspace admin approval | Confirmed; workspace enables it |
| Slack | Stricter non-Marketplace rate limits | Could not verify, removed |
| Slack | Marketplace review optional, no duration | Corrected (durations published) |
| Google | Testing: 100 users, 7-day refresh tokens | Could not verify (pages say only "a user cap" and "limited" lifetime) |
| Google | Verification before >100 users | Corrected (scope-category trigger) |
| Google | Domain, privacy policy, demo video | Confirmed with detail |
| Google | Restricted scopes need CASA | Corrected (conditional) |
| Google | No fixed SLA | Corrected (estimates given; SLA itself unverified) |
| Google | drive.file / gmail.send are not restricted | Could not verify |
| LinkedIn | Company Page + admin verification | Could not verify |
| LinkedIn | OIDC sign-in and Share are self-serve | Confirmed |
| LinkedIn | Marketing and Community Management need approval | Partly confirmed (Advertising API only) |
| LinkedIn | No published approval time | Could not verify |
| Notion | Integrations location and Public type | Corrected |
| Notion | Company, privacy, terms fields required | Could not verify (only redirect URIs confirmed) |
| Notion | Secrets location | Corrected (Configuration tab) |
| Notion | Users pick pages | Confirmed (exclusivity implied for OAuth, not stated) |
| Notion | No review for public integrations | Confirmed for authorization; listing is separate |

## Still not covered
- Setup-time figures are my estimates, not measured. Each guide says so.
- Pages not read: Google support pages on Testing limits (answer/10311615, 7454865), CASA cost (13465431), scope classifications; GitHub App vs OAuth App comparison; LinkedIn app-creation docs.
- No real setup attempts. Next step: run GitHub and Notion end to end (both self-serve, no cost) and record results here.

---

# Real run: GitHub — 2026-12-07

Method: an agent drove a real, logged-in Chrome session through GitHub's OAuth app flow with a stopwatch on each step, and took a screenshot at every step. Personal details (avatar, name, profile pane) were blurred or hidden before the images were saved. The final **Register application** button was **not clicked**, so no app was created and the client-secret screen was not seen.

## Measured agent time (click until the next target is visible)
| Step | Agent time |
|---|---|
| 1. Settings > Developer settings | 0.5 s |
| 2. Developer settings > OAuth Apps | 0.6 s |
| 3. OAuth Apps > New OAuth app | 0.6 s |
| 4. Fill name, homepage, redirect URI | <0.1 s |
| **Total, steps 1-4** | **1.8 s** |

These are agent times. A first-time person reading each screen will take longer; the per-step "you" times in the guide are estimates and are labelled that way. An earlier attempt reported 15-20 s per step; that was my own wait timeout (GitHub keeps connections open), not the real time, and was discarded.

## What the real UI showed vs. the docs-based guide
| Item | Docs-based guide said | Real UI |
|---|---|---|
| Where Developer settings is | Settings > Developer settings | It is the **last** item in a long sidebar; you must scroll |
| After clicking it | Goes to OAuth apps | Lands on the **GitHub Apps** tab; you must click OAuth Apps |
| Button | "New OAuth App" | "New OAuth app" (empty state reads "No OAuth apps") |
| Callback field | "Authorization callback URL" | Section is called **Redirect URIs**; up to 10, with an optional "Allow wildcard matching" checkbox |
| Extra options | Not mentioned | **Enable Device Flow** (off by default) and **Expire user access tokens** (on by default, gives a refresh_token) |

## Still not tested
- Clicking Register application, and what GitHub shows after it (client ID, secret generation, whether the secret is shown only once).
- The organization path for creating an app.

# Real run: Notion, Slack, Google, LinkedIn (Dec 7, 2026)

Same method as GitHub: a real logged-in Chrome, stopwatch per click, screenshot per step, personal details blurred or covered. In none of the four was an app created. Every flow was stopped before its final submit button.

| Provider | Tested up to | Not tested |
|---|---|---|
| Notion | Create integration form with the OAuth type chosen and a redirect URI entered | Saving, the client secret, the public-integration review |
| Slack | Create app dialog, pick-a-method choice, manifest paste | Creating the app, OAuth & Permissions, distribution review |
| Google | Auth Platform branding, audience, clients form | Saving the client, verification submission (waits "5 minutes to a few hours" per Google's own UI note) |
| LinkedIn | My apps and the Create an app form | Saving the app, Company Page verification, product access requests |

## Where the real UI differed from the docs
- **Notion:** the integration type defaults to API token; you must pick OAuth. The redirect URI is entered in the create dialog.
- **Slack:** the create flow starts with "Pick features", and offers Paste a manifest plus a coding-agent prompt.
- **Google:** the OAuth consent screen is now split into Branding, Audience, Clients, Data Access and Verification Center. Client types are chosen when creating a client.
- **LinkedIn:** the Page field must be a Company Page, never a member profile, and the choice cannot be undone after saving. A new "Develop with MCP" button sits beside Create app, which matters for agent use. Measured agent time: 1.6 s and 1.0 s for the two steps.

Steps without a screenshot are labelled "sourced" or "unverified" in the guide, never "tested".

# Live generator: tested on new apps — 2026-12-07

Method: the keyless agent (`lib/extractive.ts`) was run on apps it had no guide for, from this machine and once from the live server (Hubstaff). It counts as a success only if it builds a guide from the provider's own pages. Then a sample of the guides was read step by step against the page each step cites.

**Coverage:** 53 apps in the test runs. 50 produced a guide; 3 failed with a clear message asking for the docs address (Eventbrite, TikTok: pages could not be read; Freshdesk: no OAuth page found). The library then stored 90 generated guides (108 apps with the 18 checked ones). When research fails, the developer still gets a complete standard-setup guide, every step tagged Unverified and labelled as such.

## What the test found and changed
| Problem found | Example | Fix |
|---|---|---|
| Docs built with JavaScript returned an empty page | Xero, Twitch | Read through a public page renderer, provider pages only |
| A product's docs live on its parent's site | Azure DevOps on learn.microsoft.com, QuickBooks on developer.intuit.com | Accept the parent's developer site; Azure, Outlook, Teams, Twitter open the ready guide |
| Third-party sites were quoted as sources | Xero quoted getknit.dev, ClickUp quoted make.com | Only the provider's own domains count |
| Name matched inside another word | "Box" read Dropbox's docs | Whole-word matching on host and path |
| Off-topic pages used | QuickBooks quoted invoice-approval help pages | A page must mention OAuth, client ID, app secret or redirect URL |
| Social apps could never work | Reddit, Facebook filtered out as "noise" | Filter removed; only the provider's own pages are kept anyway |
| Table rows read as sentences | "Param Required Description. client_id yes…" | Table rows dropped |

## Sample read against the cited pages (6 guides)
| App | Result |
|---|---|
| Figma | Every step matches its page, including a 3-day review wait. |
| Stripe | Correct (create with the CLI, review before Marketplace listing). One sentence had broken spacing from the page text; fixed. |
| Salesforce | Correct for a connected app. No scopes sentence found, and the step says so (Unverified). |
| Xero | Correct steps. **Missed:** Xero's partner certification above 25 connections. |
| Spotify | Step 1 cited a different Spotify product (Confidence); now the main developer site is preferred. **Missed:** apps need Spotify's approval for more than 25 users. |
| Jira | Create step quoted the old Jira Server docs; Cloud docs are now ranked first. |

**What this means:** generated guides get the console steps right from the provider's own docs, but a keyword scan can miss review rules that live on other pages (Spotify, Xero). That is why they are labelled "Generated by the agent, not hand-checked", default to Medium, and list what was not found.
