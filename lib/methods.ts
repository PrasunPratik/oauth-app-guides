// How an agent can create the OAuth app for each provider. From the providers' own docs, read 2026-12-07.
// api: the provider has an API that creates the app; cli: a command-line tool does it;
// browser: only the web console works, so the agent needs a browser; human: a person must do it.
export type Method = "api" | "cli" | "browser" | "human";
export type Capability = "api" | "browser" | "shell";

export type AppMethod = { method: Method; how: string; humanOnce?: string; source: string; flow?: { title: string; method: Method; detail: string }[] };

const BROWSER: AppMethod = {
  method: "browser",
  how: "No public API creates this app: the agent clicks through the developer console in a browser.",
  source: "",
};

const GOOGLE: AppMethod = {
  method: "browser",
  how: "Google has no API for normal OAuth clients (the only one, for IAP, is deprecated): the agent uses Google Cloud Console in a browser.",
  source: "https://cloud.google.com/iap/docs/programmatic-oauth-clients",
};

export const APP_METHODS: Record<string, AppMethod> = {
  slack: {
    method: "api",
    how: "apps.manifest.create builds the whole app from a manifest and returns the client ID and secret.",
    humanOnce: "Generate an app configuration token once on api.slack.com/apps.",
    source: "https://api.slack.com/methods/apps.manifest.create",
  },
  github: {
    method: "api",
    how: "GitHub App manifest flow: the agent prepares the manifest, you click Create, the agent exchanges the code for the credentials.",
    humanOnce: "One click on GitHub's Create page.",
    source: "https://docs.github.com/en/apps/sharing-github-apps/registering-a-github-app-from-a-manifest",
    flow: [
      { title: "Prepare the app manifest", method: "api", detail: "The agent writes the manifest (name, callback URL, permissions) and opens GitHub's create page with it." },
      { title: "Click Create GitHub App", method: "human", detail: "GitHub shows the app details from the manifest. Check them and click Create." },
      { title: "Get the keys", method: "api", detail: "The agent exchanges the one-time code (valid 1 hour) for the app ID, client ID and client secret." },
    ],
  },
  microsoft: {
    method: "cli",
    how: "Azure CLI: az ad app create registers the app, az ad app credential reset makes the secret.",
    humanOnce: "Sign in once with az login (an account allowed to register apps).",
    source: "https://learn.microsoft.com/cli/azure/ad/app/credential",
  },
  google: GOOGLE, gmail: GOOGLE, "google-drive": GOOGLE, "google-calendar": GOOGLE,
  "google-sheets": GOOGLE, "google-contacts": GOOGLE, youtube: GOOGLE,
};

export const appMethod = (slug: string): AppMethod => APP_METHODS[slug] ?? BROWSER;

export const METHOD_LABEL: Record<Method, string> = { api: "API", cli: "Command line", browser: "Browser", human: "You" };

type StepLike = { who: "agent" | "you" | "either"; title: string; caption?: string; agentTime?: string };
// Steps only a person may do, whatever the agent can reach: identity, final submits, secrets, legal and approvals.
const PERSON_ONLY = /sign ?in|log ?in|verif|submit|approv|review|secret|terms|agree|payment|billing|admin|domain|video|privacy|register application|create connection|install|publish|partner id|test on your own|accept/i;
// Navigation and form-filling that a browser agent can do (or was timed doing in a real browser run).
const NAVIGATION = /^(click|open|go to|select|choose|settings|name|add|pick|build|new|fill|enable|set)\b/i;

/** Can an agent with a browser do this step? Never for person-only steps; yes for navigation and anything an agent was timed doing. */
export function agentCanDo(s: StepLike): boolean {
  const t = `${s.caption ?? ""} ${s.title}`;
  if (PERSON_ONLY.test(t) || /^click (create|register|save)$/i.test((s.caption || s.title).trim())) return false;
  return s.who !== "you" || !!s.agentTime || NAVIGATION.test((s.caption || s.title).trim());
}

/** Who does a guide step, given what the agent can do. */
export function stepMethod(step: StepLike, app: AppMethod, caps: Capability[]): Method {
  if (!agentCanDo(step)) return "human";
  if (app.method === "api" && caps.includes("api")) return "api";
  if (app.method === "cli" && caps.includes("shell")) return "cli";
  if (caps.includes("browser")) return "browser";
  return "human"; // the agent cannot reach this console: hand it to a person
}
