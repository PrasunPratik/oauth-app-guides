import type { GuideT } from "./schema";

// Composio's documented callback for a custom (your own) OAuth app. Source: docs.composio.dev custom auth configs.
export const COMPOSIO_CALLBACK = "https://backend.composio.dev/api/v3/toolkits/auth/callback";
export const COMPOSIO_DOCS = "https://docs.composio.dev/docs/custom-auth-configs";

const envName = (g: GuideT) => g.app.replace(/ \(.*\)/, "").toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_|_$/g, "");

/** The last step every guide ends with: give the credentials to whatever runs the agent, then let a user approve. */
export function connectInfo(g: GuideT) {
  const name = g.app.replace(/ \(.*\)/, "");
  const E = envName(g);
  return {
    title: `Connect your agent to ${name}`,
    composio: {
      redirectUri: COMPOSIO_CALLBACK,
      steps: [
        `In the ${name} OAuth app, set the redirect URI to ${COMPOSIO_CALLBACK} (exact match).`,
        `In Composio, create an auth config for ${name}, choose your own OAuth app, and enter the client ID, client secret and the same scopes.`,
        `Copy the auth config ID (ac_...). Your agent uses it to start a connection for each user.`,
        `The user opens the connect link, sees ${name}'s consent screen and clicks Allow. Composio stores and refreshes the tokens.`,
      ],
      docs: COMPOSIO_DOCS,
    },
    ownCode: {
      redirectUri: `https://your-app.com/oauth/${g.slug}/callback`,
      env: `${E}_CLIENT_ID=\n${E}_CLIENT_SECRET=\n${E}_REDIRECT_URI=https://your-app.com/oauth/${g.slug}/callback`,
      steps: [
        `Store the client ID and secret as server-side secrets (${E}_CLIENT_ID, ${E}_CLIENT_SECRET). Never put the secret in a prompt, a browser bundle or a repo.`,
        `Send the user to ${name}'s authorize URL with your client ID, redirect URI and scopes.`,
        `On the callback, exchange the code for an access token (and refresh token) on your server, and store them per user.`,
        `Your agent calls ${name}'s API with that user's token, and refreshes it when it expires.`,
      ],
    },
    test: `Run the connect flow with your own ${name} account: the consent screen should show your app's name and scopes, and you should get a token back. A redirect_uri_mismatch error means the URI in the OAuth app and in your config differ.`,
  };
}

/** A guide as a plain-text runbook an AI agent can follow. */
export function guideMarkdown(g: GuideT, origin: string) {
  const name = g.app.replace(/ \(.*\)/, "");
  const c = connectInfo(g);
  const tag = (w: string) => (w === "agent" ? "AGENT" : w === "you" ? "HUMAN" : "AGENT OR HUMAN");
  const L: string[] = [];
  L.push(`# ${name}: create and get approval for an OAuth app`, "");
  L.push(`Guide: ${origin}/guide/${g.slug}`, "");
  L.push(`${g.headline}`, "");
  L.push(`- Difficulty: ${g.difficulty} (${g.difficultyWhy})`, `- Setup time: ${g.quick.setup}`, `- Approval wait: ${g.quick.wait}`, `- Provider review: ${g.quick.review}`);
  if (g.meta.model === "template") L.push(`- NOTE: ${name}'s docs could not be read. These are the standard OAuth steps; every step is unverified.`);
  L.push("", "## How to run this (for an AI agent)", "");
  L.push(`Do the steps marked AGENT yourself (open pages, fill forms, draft text). At steps marked HUMAN, stop and ask the user to do it, then continue.`);
  L.push(`Never ask the user to paste a client secret into the chat. Tell them where to store it instead.`, "");
  if (g.requirements.length) { L.push("## Before you start", ""); for (const r of g.requirements) L.push(`- ${r.text} [${r.evidence}]`); L.push(""); }
  L.push("## Steps", "");
  g.steps.forEach((s, i) => {
    L.push(`### ${i + 1}. ${s.title} [${tag(s.who)}] [${s.verified ?? "unverified"}]`);
    L.push(s.detail);
    if (s.url) L.push(`Open: ${s.url}`);
    if (s.activeTime) L.push(`Time: ${s.activeTime}`);
    if (s.waitAfter && !/^(instant|none|-)$/i.test(s.waitAfter)) L.push(`Then wait: ${s.waitAfter}`);
    L.push("");
  });
  L.push(`### ${g.steps.length + 1}. ${c.title} [AGENT OR HUMAN]`);
  L.push("With Composio:");
  c.composio.steps.forEach((s, i) => L.push(`${i + 1}. ${s}`));
  L.push(`Docs: ${c.composio.docs}`, "", "With your own code:");
  c.ownCode.steps.forEach((s, i) => L.push(`${i + 1}. ${s}`));
  L.push("Environment variables (values stay empty here):", "```", c.ownCode.env, "```", `Test: ${c.test}`, "");
  if (g.blockers.length) { L.push("## What could block you", ""); for (const b of g.blockers) L.push(`- ${b.title}: ${b.whatToDo}`); L.push(""); }
  if (g.ifBlocked) L.push(`If you get stuck: ${g.ifBlocked}`, "");
  if (g.uncertain.length) { L.push("## Still uncertain", ""); for (const u of g.uncertain) L.push(`- ${u}`); L.push(""); }
  if (g.sources.length) { L.push("## Sources", ""); for (const s of g.sources) L.push(`- ${s.title}: ${s.url}`); }
  return L.join("\n");
}
