# How long it takes to create an OAuth app, and when approval is needed

Researched 2026-12-07 from official provider docs only. Creating the app (client ID and secret) is instant and self-serve for every app below. No provider publishes a creation time, so the minutes are hands-on estimates. Approval only applies to going public, certain scopes, or a marketplace listing.

| App | Create the app | Works right away | Approval only when | Official approval time |
|---|---|---|---|---|
| GitHub | ~5 min, instant | Everyone, any account | Never for OAuth (Marketplace optional) | None |
| Notion | ~5 min, instant | Any workspace | Marketplace listing only | 5–10 business days (listing) |
| Slack | ~5 min, instant | Your workspace; public distribution with no review | Slack Marketplace (optional) | Up to 10 business days preliminary, up to 10 weeks functional |
| Discord | ~5 min, instant | Bots in up to 100 servers | Bot passing 100 servers; privileged intents over 10,000 users | Not published |
| Dropbox | ~5 min, instant | Development mode | After 50 users: apply for production within 2 weeks | Not published |
| X | ~5–10 min, instant | All, but API calls are prepaid pay-per-use | Enterprise plan only | Not published |
| LinkedIn | ~10 min (needs a LinkedIn Page) | Sign in with LinkedIn, Share on LinkedIn | Community Management, Ads and other vetted APIs | Not published |
| Microsoft | ~5 min, instant | Your own organization | Other organizations: admin consent or publisher verification | Verification "in minutes" once eligible |
| HubSpot | ~10 min, instant | Up to 25 customer accounts | Marketplace listing (removes the cap) | First review within 10 business days |
| Shopify | ~10 min (needs a Partner account) | One store (custom distribution), no review | Shopify App Store | Not published |
| Zoom | ~5 min, instant | Your own Zoom account | Marketplace publishing; sharing a beta app outside your account | Not published (sharing: 3–4 business days) |
| Google (all) | ~10 min, instant | "Testing": up to 100 test users, sign-ins expire after 7 days | Going public: brand check, plus scope review for sensitive or restricted scopes | Brand: minutes, 2–3 business days if manual |
| YouTube | **~20 min, tested by our team 2026-12-07, no approval wait** | Your own channel (uploads, titles, playlists), up to 100 test users | Apps other people connect to; YouTube audit only above 100 uploads or 10,000 units a day | Scope review up to 10 business days; audit time not published |
| Google Calendar | ~10 min, instant | Testing mode | Public launch (sensitive scopes) | Up to 10 business days |
| Google Contacts | ~10 min, instant | Testing mode; profile and email need only the brand check | Public launch with contacts scopes (sensitive) | Up to 10 business days |
| Google Sheets | ~10 min, instant | Testing mode | Public launch (spreadsheets scope is sensitive) | Up to 10 business days |
| Google Drive | ~10 min, instant | Testing mode; drive.file needs no scope review | Full Drive access (restricted) | About 6 weeks plus a yearly security assessment |
| Gmail | ~10 min, instant | Testing mode | Reading or changing mail (restricted scopes) | About 6 weeks plus a yearly security assessment |

YouTube uploads (official docs): default 100 uploads a day; public and unlisted uploads need no audit within that. In Google's Testing mode, sign-ins expire after 7 days.

Not confirmed on an official page: YouTube, Calendar and Contacts scope tiers (no Google page labels them); Dropbox's 500-user development limit (the page contradicts itself); whether X sign-in works with no credits.

## Sources
- Google: support.google.com/cloud/answer/15549257 · 15549945 · 13464321 · 13463817 · developers.google.com/identity/protocols/oauth2 (and /production-readiness/brand-verification, sensitive-scope-verification, restricted-scope-verification) · Gmail, Drive, Sheets, Calendar scope pages · developers.google.com/youtube/v3/guides/quota_and_compliance_audits
- GitHub: docs.github.com/en/apps/oauth-apps/building-oauth-apps/creating-an-oauth-app · registering-a-github-app
- Notion: developers.notion.com/docs/authorization · guides/get-started/public-connections · marketplace-listing
- Slack: docs.slack.dev/app-management/distribution · slack-marketplace/slack-marketplace-review-guide
- Discord: docs.discord.com/developers/topics/oauth2 · events/gateway
- Dropbox: docs.dropboxapi.com/dropbox-api/docs/developer-resources/developer-guide
- X: docs.x.com/fundamentals/developer-portal · x-api/getting-started/pricing
- LinkedIn: learn.microsoft.com/en-us/linkedin/shared/authentication/getting-access · marketing/community-management-app-review
- Microsoft: learn.microsoft.com/en-us/entra/identity-platform/quickstart-register-app · publisher-verification-overview
- HubSpot: developers.hubspot.com/docs/apps/developer-platform/build-apps/manage-apps-in-hubspot · app-marketplace-listing-requirements
- Shopify: shopify.dev/docs/apps/launch/distribution · app-store-review/review-process
- Zoom: developers.zoom.us/docs/build-flow/create-oauth-apps/ · distribute/app-review-process/ · sharing-private-and-beta-apps/
