import fs from "node:fs";
import puppeteer from "puppeteer-core";
const OUT = process.env.REPO_ROOT + "/public/steps/slack";
const b = await puppeteer.connect({ browserURL: "http://127.0.0.1:9222", defaultViewport: null });
const page = (await b.pages()).find((p) => p.url().includes("api.slack.com"));
await page.bringToFront(); await page.setViewport({ width: 1280, height: 800 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const box = (txt, exact = false) => page.evaluate((t, exact) => { const e = [...document.querySelectorAll("a,button,[role=button],label,div,li")].filter((x) => { const r = x.getBoundingClientRect(); const tx = (x.innerText || "").trim().replace(/\s+/g, " "); return r.width > 0 && r.width < 700 && (exact ? tx === t : tx.startsWith(t)); }).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, txt, exact);
const pct = (r) => r && ({ x: +(r.x / 1280 * 100).toFixed(1), y: +(r.y / 800 * 100).toFixed(1), w: +(r.w / 1280 * 100).toFixed(1), h: +(r.h / 800 * 100).toFixed(1) });
const res = JSON.parse(fs.readFileSync("slack_result.json"));
// fix step 2 hotspot: the Pick features card
const pf = await box("Pick features");
res[1].hotspot = pct(pf);
// S3: select Pick features
let t0 = performance.now();
await page.mouse.click(pf.x + pf.w / 2, pf.y + pf.h / 2); await sleep(300);
const s3 = (performance.now() - t0) / 1000 - 0.3; await sleep(500);
const cont = await box("Continue", true);
res.push({ n: 3, s: s3, hotspot: pct(cont) });
await page.screenshot({ path: `${OUT}/3.png` });
// S4: Continue -> see next screen
t0 = performance.now();
await page.mouse.click(cont.x + cont.w / 2, cont.y + cont.h / 2); await sleep(1500);
const s4 = (performance.now() - t0) / 1000 - 1.5;
const txt = await page.evaluate(() => [...document.querySelectorAll("[role=dialog], .c-modal, [class*=modal]")].map((e) => e.innerText.replace(/\s+/g, " ").slice(0, 500)).slice(-1));
console.log("next screen:", JSON.stringify(txt), "| url:", page.url());
await page.screenshot({ path: "ex_slack4.png" });
res.push({ n: 4, s: s4 });
fs.writeFileSync("slack_result.json", JSON.stringify(res, null, 2));
b.disconnect();
