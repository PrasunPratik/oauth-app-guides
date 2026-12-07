// End-to-end tester: runs the COMPLETE setup flow for each app, by all three ways.
//   manual: a signed-in person follows the guide's stages in Chrome until "Setup complete", then checks the dashboard.
//   mcp:    an agent talks to /api/mcp (JSON-RPC); at every "your turn" step a person finishes it on the live link.
//   api:    the same agent over plain REST (/api/sessions).
// Apps: every library guide, plus new apps generated live first (--new "Pipedrive,Wix").
//
// Usage: npm run test:flows                       (all library apps, all 3 ways, against localhost:3000)
//        BASE=https://oauth-guides-two.vercel.app npm run test:flows -- --apps github,gmail --new Pipedrive
//        CHROME=/path/to/chrome   (default: Google Chrome on macOS)
import { chromium } from "playwright-core";

const BASE = process.env.BASE || "http://localhost:3000";
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const arg = (k) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const WAYS = (arg("--ways") || "manual,mcp,api").split(",");
const SECRET = "tester-secret-" + Math.random().toString(36).slice(2, 8);
const CAPS = [["api", "browser", "shell"], ["browser"], ["api"], []]; // rotate what the agent can do

const j = async (url, opt = {}) => {
  const r = await fetch(BASE + url, { ...opt, headers: { "content-type": "application/json", ...(opt.headers || {}) } });
  const text = await r.text();
  if (text.includes(SECRET)) throw new Error(`SECRET LEAKED in response of ${url}`);
  const body = JSON.parse(text);
  if (!r.ok) throw new Error(`${url} -> ${r.status} ${text.slice(0, 160)}`);
  return body;
};

// Agent transport: the same calls over MCP or REST.
const transports = {
  mcp: {
    async call(name, args) {
      const r = await j("/api/mcp", { method: "POST", headers: { accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: Date.now(), method: "tools/call", params: { name, arguments: args } }) });
      const t = r.result?.content?.[0]?.text;
      if (r.result?.isError) throw new Error(`${name}: ${t}`);
      return JSON.parse(t);
    },
    start: (app, caps) => transports.mcp.call("start_setup", { app, agent: "Tester (MCP)", capabilities: caps }),
    get: (id) => transports.mcp.call("get_session", { session: id }),
    report: (id, n, status) => transports.mcp.call("report_step", { session: id, step: n, status }),
    keys: (id) => transports.mcp.call("save_keys", { session: id, clientId: "tester-client-9999", clientSecret: SECRET }),
  },
  api: {
    start: (app, caps) => j("/api/sessions", { method: "POST", body: JSON.stringify({ app, agent: "Tester (API)", capabilities: caps }) }),
    get: (id) => j(`/api/sessions/${id}`),
    report: (id, n, status) => j(`/api/sessions/${id}/steps/${n}`, { method: "POST", body: JSON.stringify({ status }) }),
    keys: (id) => j(`/api/sessions/${id}/keys`, { method: "POST", body: JSON.stringify({ clientId: "tester-client-9999", clientSecret: SECRET }) }),
  },
};

// The person: finishes "your turn" steps on the live session page.
async function personDoes(page, watch, step, isKeys, isConnect) {
  if (!page.url().startsWith(watch)) await page.goto(watch, { waitUntil: "networkidle" });
  await page.waitForTimeout(400);
  if (isKeys) {
    await page.getByLabel("Client ID").fill("tester-client-1234", { timeout: 8000 });
    await page.getByLabel("Client secret").fill(SECRET);
    await page.getByRole("button", { name: "Save to Composio" }).click();
  } else if (isConnect) {
    await page.getByRole("button", { name: "I connected a test user" }).click({ timeout: 8000 });
  } else {
    await page.locator("li", { hasText: step.title }).getByRole("button", { name: "I did it, continue" }).first().click({ timeout: 8000 });
  }
}

async function agentFlow(way, slug, caps, page) {
  const t = transports[way];
  let s = await t.start(slug, caps);
  const total = s.steps.length, KEYS = total - 1;
  const methods = s.steps.map((x) => x.method);
  for (let guard = 0; !s.complete && guard < total * 4; guard++) {
    const step = s.steps[s.next - 1];
    if (step.method === "human") {
      if (step.status !== "needs_you") s = await t.report(s.session, step.n, "needs_you");
      await personDoes(page, s.watch, step, step.n === KEYS, step.n === total);
      for (let k = 0; k < 20; k++) { s = await t.get(s.session); if (s.steps[step.n - 1].status === "done") break; await page.waitForTimeout(300); }
      if (s.steps[step.n - 1].status !== "done") throw new Error(`step ${step.n} not done after the person finished it`);
    } else if (step.n === KEYS) {
      s = await t.keys(s.session);
    } else {
      await t.report(s.session, step.n, "working");
      s = await t.report(s.session, step.n, "done");
    }
  }
  if (!s.complete) throw new Error("session did not complete");
  if (!/^ac_/.test(s.keys?.authConfigId || "")) throw new Error("no auth config ID at the end");
  // The live page must show the finish too.
  await page.goto(s.watch, { waitUntil: "networkidle" });
  await page.getByText("Setup complete").waitFor({ timeout: 8000 });
  return `${total} steps [${methods.map((m) => m[0].toUpperCase()).join("")}]`;
}

async function manualFlow(slug, page) {
  await page.goto(`${BASE}/guide/${slug}`, { waitUntil: "networkidle" });
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem("oauth-guides:mode", "manual"); });
  await page.reload({ waitUntil: "networkidle" });
  let n = 0;
  for (; n < 40; n++) {
    if (await page.getByText("Setup complete").count()) break;
    const connect = page.getByRole("button", { name: "Connect a test user", exact: true });
    if (await connect.count()) {
      await connect.click();
      await page.getByRole("button", { name: "Allow", exact: true }).click();
      await page.getByText("Connected", { exact: true }).waitFor({ timeout: 8000 });
      continue;
    }
    await page.getByRole("button", { name: /^(Mark done|I have my keys|Next: .+)$/ }).click({ timeout: 8000 });
  }
  await page.getByText("Setup complete").waitFor({ timeout: 8000 });
  if (!(await page.getByText("All done").count())) throw new Error("progress does not show All done");
  // The dashboard must list the app as done or waiting for approval.
  await page.goto(`${BASE}/`, { waitUntil: "networkidle" });
  const row = page.locator("li", { has: page.getByText(/^(Done|Waiting for approval)$/) }).filter({ hasText: (await page.evaluate((s) => JSON.parse(localStorage.getItem("og:apps") || "[]").find((a) => a.slug === s)?.app || s, slug)) });
  if (!(await row.count())) throw new Error("dashboard does not show the finished app");
  return `${n} clicks`;
}

async function generate(name) {
  const r = await fetch(`${BASE}/api/generate`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ query: name }) });
  const lines = (await r.text()).trim().split("\n").map((l) => JSON.parse(l));
  const end = lines.at(-1);
  if (end.type !== "done") throw new Error(end.message || "generation failed");
  return end.slug;
}

const browser = await chromium.launch({ executablePath: CHROME });
const lib = (await j("/api/guides")).guides.filter((g) => !g.origin || g.origin !== "generated").map((g) => g.slug);
let apps = arg("--apps") ? arg("--apps").split(",") : lib;
const results = [];
for (const name of (arg("--new") || "").split(",").filter(Boolean)) {
  try { const slug = await generate(name); apps.push(slug); results.push({ app: slug, way: "generate", ok: true, info: `generated live from "${name}"` }); }
  catch (e) { results.push({ app: name, way: "generate", ok: false, info: e.message }); }
}
let i = 0;
for (const app of apps) {
  for (const way of WAYS) {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.addCookies([{ name: "og_user", value: encodeURIComponent(JSON.stringify({ name: "Test Person", email: "tester@example.com", company: "Test Co" })), url: BASE }]);
    const page = await ctx.newPage();
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const caps = CAPS[i++ % CAPS.length];
    const t0 = Date.now();
    try {
      const info = way === "manual" ? await manualFlow(app, page) : await agentFlow(way, app, caps, page);
      if (errors.length) throw new Error("page error: " + errors[0]);
      results.push({ app, way, ok: true, info: `${info}${way === "manual" ? "" : ` caps=${caps.join("+") || "none"}`}`, s: ((Date.now() - t0) / 1000).toFixed(1) });
    } catch (e) {
      results.push({ app, way, ok: false, info: e.message.split("\n")[0].slice(0, 140), s: ((Date.now() - t0) / 1000).toFixed(1) });
      await page.screenshot({ path: `/tmp/test-flows-${app}-${way}.png` }).catch(() => {});
    }
    await ctx.close();
    const r = results.at(-1);
    console.log(`${r.ok ? "PASS" : "FAIL"}  ${app.padEnd(16)} ${way.padEnd(7)} ${String(r.s ?? "").padStart(5)}s  ${r.info}`);
  }
}
await browser.close();
const fail = results.filter((r) => !r.ok);
console.log(`\n${results.length - fail.length} passed, ${fail.length} failed (${apps.length} apps x ${WAYS.length} ways) against ${BASE}`);
console.log("Step key: H = you (person), A = API, C = command line, B = browser");
process.exit(fail.length ? 1 : 0);
