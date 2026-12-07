import { Guide, GuideT, slugify } from "./schema";
import { libraryGuides } from "./store";

// When the research agent cannot read an app's docs, the developer still gets a complete, usable guide: the
// standard OAuth app setup that almost every provider follows, with typical times. Nothing in it comes from the
// app's own pages, so every step and claim is tagged Unverified and the page says it is a template.
export function templateGuide(query: string, reason: string): GuideT {
  const host = query.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").split(/[/?#]/)[0];
  const raw = host.includes(".") ? host.split(".").slice(-2, -1)[0] : query.trim();
  const app = raw.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).slice(0, 40) || "This app";
  const website = host.includes(".") ? host : `${app.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`;
  const find = (what: string) => `https://www.google.com/search?q=${encodeURIComponent(`${app} ${what}`)}`;
  const u = "unverified" as const;
  const taken = new Set(libraryGuides().map((g) => g.slug));
  const base = slugify(app) || `app-${Date.now().toString(36)}`;
  const g = {
    slug: taken.has(base) ? `${base}-guide` : base,
    app, website,
    logo: `https://www.google.com/s2/favicons?domain=${encodeURIComponent(website)}&sz=128`,
    category: "Template",
    summary: `The usual OAuth app setup, applied to ${app}. ${reason}`,
    headline: "Standard OAuth setup: about 30 minutes, review only if you publish widely.",
    quick: { setup: "~30 min", wait: "0-2 weeks", review: "Optional" as const },
    difficulty: "medium" as const,
    difficultyWhy: `Most providers let you register an app yourself in minutes, then review it before public launch. ${app}'s own rules were not read, so this is the typical case.`,
    timeEstimate: { setup: "About 30 minutes (typical)", approval: "None for private use; days to 2 weeks if a review applies (typical)", approvalEvidence: u },
    needsApproval: false,
    steps: [
      { title: "Find the developer console", caption: "Open the developer console", detail: `Sign in to ${app} and open its developer portal (often developers.${website} or Settings > Developer / Integrations / API).`, who: "agent" as const, activeTime: "~3 min", waitAfter: "Instant", url: find("developer portal OAuth app"), verified: u },
      { title: "Create the OAuth app", caption: "Create a new app", detail: "Choose Create app (sometimes called Integration, Client or Connected app). Give it a name, your homepage URL and a support email.", who: "you" as const, activeTime: "~5 min", waitAfter: "Instant", url: find("create OAuth app"), verified: u },
      { title: "Add the redirect URI", caption: "Add your redirect URI", detail: "Paste the exact callback URL your agent uses, for example Composio's https://backend.composio.dev/api/v3/toolkits/auth/callback. It must match character for character.", who: "either" as const, activeTime: "~2 min", waitAfter: "Instant", url: find("OAuth redirect URI"), verified: u },
      { title: "Choose scopes", caption: "Pick the scopes you need", detail: "Request only the permissions your agent uses. Broad or sensitive scopes are what usually trigger a review.", who: "either" as const, activeTime: "~5 min", waitAfter: "Instant", url: find("OAuth scopes"), verified: u },
      { title: "Copy the client ID and secret", caption: "Copy client ID and secret", detail: "Copy the client ID and secret into your secret store or Composio auth config. Secrets are often shown only once.", who: "you" as const, activeTime: "~2 min", waitAfter: "Instant", verified: u },
      { title: "Submit for review if publishing", caption: "Submit for review", detail: `Private and test use usually works at once. If ${app} lists public apps or limits unreviewed apps, submit for review with a description, privacy policy and a short demo video.`, who: "you" as const, activeTime: "~30 min", waitAfter: "Days to 2 weeks (typical)", url: find("app review OAuth"), verified: u },
    ],
    requirements: [
      { text: `A ${app} account with access to its developer settings`, evidence: u },
      { text: "A public homepage and privacy policy URL (needed by most reviews)", evidence: u },
      { text: "An exact HTTPS redirect URI", evidence: u },
    ],
    blockers: [
      { title: "Unreviewed app limits", detail: "Many providers cap users or show warnings until the app is reviewed.", whatToDo: "Test with your own account first; submit for review before inviting real users.", evidence: u },
      { title: "Redirect URI mismatch", detail: "The most common setup error.", whatToDo: "Copy the callback URL exactly, including https and any trailing slash.", evidence: u },
    ],
    agentCan: ["Open the developer console and the app form", "Fill in the name, URLs, redirect URI and scopes once you are signed in", "Draft the review description and demo video script"],
    youMust: ["Sign in and accept the developer terms", "Copy the client secret into your secret store", "Submit the review and answer the provider's emails"],
    ifBlocked: `Search ${app}'s developer docs or forum for the exact error, or contact its developer support with your client ID (never the secret).`,
    uncertain: [reason, `Every step here is the standard pattern, not read from ${app}'s pages. Check each in ${app}'s console.`, "Times are typical estimates."],
    sources: [],
    meta: { origin: "generated" as const, generatedAt: new Date().toISOString(), model: "template", tested: false, trace: { searches: [], read: [], downgraded: 0, fetchedPages: 0 } },
  };
  return Guide.parse(g);
}
