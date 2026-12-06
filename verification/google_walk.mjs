import fs from "node:fs";
import puppeteer from "puppeteer-core";
const OUT = process.env.REPO_ROOT + "/public/steps/google"; fs.mkdirSync(OUT, { recursive: true });
const PROJ = "YOUR_PROJECT_ID";
const b = await puppeteer.connect({ browserURL: "http://127.0.0.1:9222", defaultViewport: null });
const page = (await b.pages()).find((p) => p.url().includes("console.cloud.google.com"));
await page.bringToFront(); await page.setViewport({ width: 1280, height: 900 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const cover = () => page.evaluate(() => {
  document.querySelectorAll(".__cover").forEach((e) => e.remove());
  for (const [x, y, w, h] of [[196, 4, 164, 40], [1226, 4, 44, 38]]) { const d = document.createElement("div"); d.className = "__cover"; d.style.cssText = `position:fixed;left:${x}px;top:${y}px;width:${w}px;height:${h}px;background:#2b2e33;border-radius:20px;z-index:2147483647`; document.body.appendChild(d); }
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode()); ) if (/My First Project|your-gcp-project|YOUR_NAME/i.test(n.nodeValue)) n.nodeValue = n.nodeValue.replace(/My First Project|your-gcp-project-\d+|YOUR_NAME[^ ]*/gi, "your-project");
});
const box = (txt, exact = true) => page.evaluate((t, exact) => { const e = [...document.querySelectorAll("a,button,[role=button],[role=combobox],[role=option],label,span,div,mat-select")].filter((x) => { const r = x.getBoundingClientRect(); const tx = (x.innerText || x.getAttribute("aria-label") || "").trim().replace(/\s+/g, " "); return r.width > 0 && r.width < 700 && r.y > 50 && (exact ? tx === t : tx.startsWith(t)); }).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, txt, exact);
const pct = (r) => r && ({ x: +(r.x / 1280 * 100).toFixed(1), y: +(r.y / 900 * 100).toFixed(1), w: +(r.w / 1280 * 100).toFixed(1), h: +(r.h / 900 * 100).toFixed(1) });
const out = [];

// G1: Google Auth Platform nav (main pane hidden)
let t0 = performance.now();
await page.goto(`https://console.cloud.google.com/auth/overview?project=${PROJ}`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => /Branding/.test(document.body.innerText) && /Data Access/.test(document.body.innerText), { timeout: 60000, polling: 300 });
out.push({ n: 1, s: (performance.now() - t0) / 1000 });
await sleep(2500); await cover();
await page.evaluate(() => { const o = document.createElement("div"); o.className = "__cover"; o.style.cssText = "position:fixed;left:272px;top:50px;right:0;bottom:0;background:#34373d;z-index:2147483646;border-radius:24px 0 0 0"; document.body.appendChild(o); });
await sleep(300);
out[0].hotspot = pct(await box("Branding"));
await page.screenshot({ path: `${OUT}/1.png` });

// G2: Create OAuth client form
t0 = performance.now();
await page.goto(`https://console.cloud.google.com/auth/clients/create?project=${PROJ}`, { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => /Application type/.test(document.body.innerText), { timeout: 60000, polling: 300 });
out.push({ n: 2, s: (performance.now() - t0) / 1000 });
await sleep(2000); await cover();
out[1].hotspot = pct(await box("Application type", false));
await page.screenshot({ path: `${OUT}/2.png` });
console.log("form text:", (await page.evaluate(() => document.body.innerText.replace(/\s+/g, " "))).slice(0, 600));
fs.writeFileSync("google_result.json", JSON.stringify(out, null, 2));
b.disconnect();
