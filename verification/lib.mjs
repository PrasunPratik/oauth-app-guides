import puppeteer from "puppeteer-core";
import fs from "node:fs";
export const OUT = process.env.REPO_ROOT + "/public/steps";
export async function connect(match) {
  const b = await puppeteer.connect({ browserURL: "http://127.0.0.1:9222", defaultViewport: null });
  const pages = await b.pages();
  const page = pages.find((p) => p.url().includes(match)) || (await b.newPage());
  await page.setViewport({ width: 1280, height: 1000 });
  return { b, page };
}
// hide anything personal before a screenshot: blur every avatar-like image, replace identity text
export async function redact(page, names = []) {
  await page.evaluate((names) => {
    const st = document.createElement("style");
    st.textContent = `img[src*="avatars"], img.avatar, img.avatar-user, img[alt^="@"], .avatar, [class*="avatar" i] img { filter: blur(12px) !important; }`;
    document.head.appendChild(st);
    const rep = (t) => names.reduce((a, n) => a.split(n).join(n.includes(" ") ? "Your Name" : "your-username"), t);
    const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = w.nextNode()); ) if (names.some((x) => n.nodeValue.includes(x))) n.nodeValue = rep(n.nodeValue);
    document.querySelectorAll("input,textarea").forEach((i) => { if (names.some((x) => (i.value || "").includes(x))) i.value = rep(i.value); });
    document.querySelectorAll("[aria-label],[title],[alt]").forEach((e) => ["aria-label", "title", "alt"].forEach((k) => { const v = e.getAttribute(k); if (v && names.some((x) => v.includes(x))) e.setAttribute(k, rep(v)); }));
  }, names);
}
// screenshot + bounding box (in % of viewport) of the click target
export async function shot(page, slug, n, hotSel) {
  fs.mkdirSync(`${OUT}/${slug}`, { recursive: true });
  let hotspot;
  if (hotSel) {
    const box = await page.evaluate((sel) => {
      const el = [...document.querySelectorAll(sel)].find((e) => e.getBoundingClientRect().width > 0) || [...document.querySelectorAll("a,button,summary,input,label,h2,h3,span")].find((e) => e.textContent.trim() === sel);
      if (!el) return null;
      el.scrollIntoView({ block: "center" });
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, w: r.width, h: r.height, vw: innerWidth, vh: innerHeight };
    }, hotSel);
    if (box) hotspot = { x: +(box.x / box.vw * 100).toFixed(1), y: +(box.y / box.vh * 100).toFixed(1), w: +(box.w / box.vw * 100).toFixed(1), h: +(box.h / box.vh * 100).toFixed(1) };
  }
  await new Promise((r) => setTimeout(r, 250));
  await page.screenshot({ path: `${OUT}/${slug}/${n}.png` });
  return hotspot;
}
export async function timed(label, fn) {
  const t0 = performance.now();
  const v = await fn();
  const s = (performance.now() - t0) / 1000;
  console.log(`${label}: ${s.toFixed(1)}s`);
  return { v, s };
}
