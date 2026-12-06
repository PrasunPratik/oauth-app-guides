import fs from "node:fs";
import { connect, redact, shot, timed } from "./lib.mjs";
const NAMES = (process.env.REDACT_NAMES || "").split(",").filter(Boolean);
const { b, page } = await connect("github.com");
const steps = [];
const go = (u) => page.goto(u, { waitUntil: "networkidle2" });
const clickTo = async (sel, path, nextSel) => { const els = await page.$$(sel); let target; for (const e of els) { if (await e.boundingBox()) { target = e; break; } } await target.click(); await page.waitForFunction((p) => location.pathname === p, { timeout: 20000 }, path); await page.waitForFunction((q) => [...document.querySelectorAll(q)].some((e) => e.getBoundingClientRect().width > 0), { timeout: 20000 }, nextSel); };

// S1
await go("https://github.com/settings/profile");
await redact(page, NAMES);
// step 1: hide the whole profile pane; only the sidebar link matters here
await page.evaluate(() => { const o = document.createElement("div"); o.style.cssText = "position:fixed;left:310px;top:0;right:0;bottom:0;background:rgba(13,17,23,.92);backdrop-filter:blur(20px);z-index:99999"; document.body.appendChild(o); window.scrollTo(0, document.body.scrollHeight); });
let hs = await shot(page, "github", 1, 'a[href="/settings/apps"]');
let t = await timed("S1 Settings -> Developer settings", async () => { await clickTo('a[href="/settings/apps"]', "/settings/apps", 'a[href="/settings/developers"]'); });
steps.push({ n: 1, hotspot: hs, agentSeconds: t.s });

// S2
await redact(page, NAMES);
hs = await shot(page, "github", 2, 'a[href="/settings/developers"]');
t = await timed("S2 Developer settings -> OAuth Apps", async () => { await clickTo('a[href="/settings/developers"]', "/settings/developers", 'a[href="/settings/applications/new"]'); });
steps.push({ n: 2, hotspot: hs, agentSeconds: t.s });

// S3
await redact(page, NAMES);
hs = await shot(page, "github", 3, 'a[href="/settings/applications/new"]');
t = await timed("S3 OAuth Apps -> New OAuth App", async () => { await clickTo('a[href="/settings/applications/new"]', "/settings/applications/new", '#oauth_application_name'); });
steps.push({ n: 3, hotspot: hs, agentSeconds: t.s });

// S4 fill the form (nothing is submitted)
const fields = await page.evaluate(() => [...document.querySelectorAll("form input, form textarea")].map((i) => ({ name: i.name, id: i.id, type: i.type, ph: i.placeholder })));

t = await timed("S4 Fill form", async () => {
  await page.type('#oauth_application_name', "My Agent App");
  await page.type('#oauth_application_url', "https://example.com");
  await page.type('#oauth_application_application_callback_urls_attributes_0_url', "https://example.com/api/auth/callback");
});
await redact(page, NAMES);
hs = await shot(page, "github", 4, '#oauth_application_application_callback_urls_attributes_0_url');
steps.push({ n: 4, hotspot: hs, agentSeconds: t.s });

// S5 register button: screenshot only, NOT clicked
const btn = await page.evaluate(() => [...document.querySelectorAll("button, input[type=submit]")].map((e) => (e.textContent || e.value).trim()).filter(Boolean));
console.log("buttons:", btn);
hs = await shot(page, "github", 5, 'button[type="submit"].btn-primary, form button.btn-primary');
steps.push({ n: 5, hotspot: hs, agentSeconds: null, note: "not clicked" });

fs.writeFileSync("gh_result.json", JSON.stringify(steps, null, 2));
console.log(JSON.stringify(steps, null, 2));
b.disconnect();
