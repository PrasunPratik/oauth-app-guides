import fs from "node:fs";
import puppeteer from "puppeteer-core";
const OUT = process.env.REPO_ROOT + "/public/steps/notion";
fs.mkdirSync(OUT, { recursive: true });
const NAMES = (process.env.REDACT_NAMES || "").split(",").filter(Boolean);
const CLIP = { x: 270, y: 0, width: 1010, height: 900 };
const b = await puppeteer.connect({ browserURL: "http://127.0.0.1:9222", defaultViewport: null });
const page = (await b.pages()).find((p) => p.url().includes("notion.com/developers")) || (await b.pages()).find((p) => p.url().includes("notion.com"));
await page.bringToFront(); await page.setViewport({ width: 1280, height: 1000 });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const redact = () => page.evaluate((names) => {
  const rep = (t) => names.reduce((a, n) => a.split(n).join(n.includes(" ") ? "Your Name" : "your-username"), t);
  const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n; (n = w.nextNode()); ) if (names.some((x) => n.nodeValue.includes(x))) n.nodeValue = rep(n.nodeValue);
  document.querySelectorAll("[placeholder],[aria-label],[title],[alt]").forEach((e) => ["placeholder", "aria-label", "title", "alt"].forEach((k) => { const v = e.getAttribute(k); if (v && names.some((x) => v.includes(x))) e.setAttribute(k, rep(v)); }));
  document.querySelectorAll("img").forEach((i) => { if (/avatar|profile|user/i.test(i.src + i.alt)) i.style.filter = "blur(10px)"; });
}, NAMES);
const find = (txt, minY = 0) => page.evaluate((t, minY) => { const e = [...document.querySelectorAll("div[role=button],button,a,label,input,[role=radio],[role=tab],h2,div")].filter((x) => x.getBoundingClientRect().width > 0 && x.getBoundingClientRect().y > minY && ((x.innerText || "").trim().startsWith(t) || x.getAttribute("placeholder")?.includes(t))).sort((a, b) => a.getBoundingClientRect().width * a.getBoundingClientRect().height - b.getBoundingClientRect().width * b.getBoundingClientRect().height)[0]; if (!e) return null; const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, w: r.width, h: r.height }; }, txt, minY);
const hot = (r) => r && ({ x: +(((r.x - CLIP.x) / CLIP.width) * 100).toFixed(1), y: +((r.y / CLIP.height) * 100).toFixed(1), w: +((r.w / CLIP.width) * 100).toFixed(1), h: +((r.h / CLIP.height) * 100).toFixed(1) });
const shot = async (n, label, minY = 0) => { await redact(); await sleep(900); await page.screenshot({ path: `${OUT}/${n}.png`, clip: CLIP }); const r = label ? await find(label, minY) : null; return hot(r); };
const out = [];

// S1: open the connections page
let t0 = performance.now();
await page.goto("https://app.notion.com/developers/connections", { waitUntil: "domcontentloaded" });
await page.waitForFunction(() => [...document.querySelectorAll("a,button,[role=button]")].some((e) => e.getBoundingClientRect().width > 0 && /New connection/.test(e.innerText)), { timeout: 60000, polling: 300 });
out.push({ n: 1, s: (performance.now() - t0) / 1000, hotspot: await shot(1, "Developer connections", 100) });

// S2: click New connection
const nc = await find("New connection"); out.push({ n: 2, hotspot: hot(nc) });
await shot(2); 
t0 = performance.now();
await page.evaluate(() => [...document.querySelectorAll("a,button,[role=button]")].find((e) => e.getBoundingClientRect().width > 0 && /New connection/.test(e.innerText))?.click());
await page.waitForSelector("[role=dialog]", { timeout: 15000 });
out[1].s = (performance.now() - t0) / 1000;
await sleep(1200);

// S3: name field in dialog
out.push({ n: 3, s: 0.05, hotspot: await shot(3, "Your Name’s connection") });
// S4: choose OAuth
const oauthBox = await page.evaluate(() => { const els = [...document.querySelectorAll("[role=dialog] *")].filter((e) => { const t = (e.innerText || "").trim(); const r = e.getBoundingClientRect(); return t.startsWith("OAuth") && t.includes("User-scoped") && r.width > 300 && r.height < 120; }).sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height); const q = els[0].getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; });
console.log("oauthBox", JSON.stringify(oauthBox));
t0 = performance.now();
await page.mouse.click(oauthBox.x + 20, oauthBox.y + 22);
await sleep(400);
const s4 = (performance.now() - t0) / 1000 - 0.4;
await redact(); await sleep(700);
const afterOauth = await page.evaluate(() => [...document.querySelectorAll("[role=dialog] *")].filter((e) => e.children.length === 0 && (e.innerText || "").trim()).map((e) => e.innerText.trim()).slice(0, 40));
console.log("dialog text after OAuth:", JSON.stringify(afterOauth));
await page.screenshot({ path: `${OUT}/4.png`, clip: CLIP });
const oauthAfter = await page.evaluate(() => { const els = [...document.querySelectorAll("[role=dialog] *")].filter((e) => { const t = (e.innerText || "").trim(); const r = e.getBoundingClientRect(); return t.startsWith("OAuth") && t.includes("User-scoped") && r.width > 300 && r.height < 120; }).sort((a, b) => a.getBoundingClientRect().height - b.getBoundingClientRect().height); const q = els[0].getBoundingClientRect(); return { x: q.x, y: q.y, w: q.width, h: q.height }; });
out.push({ n: 4, s: s4, hotspot: hot(oauthAfter) });
// S5: Create connection button (NOT clicked)
const createBox = await find("Create connection");
await page.evaluate(() => document.querySelector("[role=dialog]")?.querySelectorAll("*").forEach(() => {}));
await redact(); await sleep(300);
await page.screenshot({ path: `${OUT}/5.png`, clip: CLIP });
out.push({ n: 5, hotspot: hot(createBox), note: "not clicked" });
// close dialog WITHOUT creating
await page.keyboard.press("Escape"); await sleep(800);
const left = await page.evaluate(() => document.body.innerText.includes("No connections yet"));
console.log("closed; 'No connections yet' still shown:", left);
console.log(JSON.stringify(out, null, 1));
fs.writeFileSync("notion_result.json", JSON.stringify(out, null, 2));
b.disconnect();
