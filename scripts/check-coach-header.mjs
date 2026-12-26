// Comprobación con navegador real de la cabecera de /coach (jsdom no mide el diseño).
// Uso: npx ng build --configuration production && node scripts/check-coach-header.mjs
// Mide, en 13 idiomas y a 320/360/390 px (y con la cabecera ampliada al 150 % como prueba de esfuerzo):
// alto de la cabecera <= 80 px, chapa en una sola línea, sin solapes y objetivos táctiles >= 44 px.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { chromium } from 'playwright';

const root = path.resolve('dist/Public-BlackSugar21/browser');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const server = http.createServer((req, res) => {
  let f = path.join(root, decodeURIComponent(req.url.split('?')[0]));
  if (!f.startsWith(root)) { res.writeHead(403).end(); return; }
  if (fs.existsSync(f) && fs.statSync(f).isDirectory()) f = path.join(f, 'index.html');
  if (!fs.existsSync(f)) f = fs.existsSync(path.join(root, 'index.csr.html')) ? path.join(root, 'index.csr.html') : path.join(root, 'index.html');
  res.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' });
  fs.createReadStream(f).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}`;
const langs = ['es-CL', 'en', 'pt-BR', 'fr', 'de', 'it', 'ja', 'ko', 'zh-CN', 'ar', 'hi', 'ru', 'tr'];
const widths = [320, 360, 390];
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined });
const fails = [];
let heights = new Set();
for (const locale of langs) for (const w of widths) for (const stress of [false, true]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: 760 }, locale, hasTouch: true, isMobile: true, reducedMotion: 'reduce' });
  const page = await ctx.newPage();
  await page.goto(`${base}/coach`, { waitUntil: 'load' });
  await page.waitForSelector('.cw-head', { timeout: 15000 });
  await page.evaluate(() => document.querySelector('[data-analytics-banner]')?.remove());
  if (stress) await page.addStyleTag({ content: '.cw-head{zoom:1.5}' });
  await page.waitForTimeout(400);
  const m = await page.evaluate(() => {
    const r = (e) => e.getBoundingClientRect();
    const vis = (e) => { const b = r(e); const s = getComputedStyle(e); return b.width > 2 && b.height > 2 && s.visibility !== 'hidden' && s.display !== 'none'; };
    const head = document.querySelector('.cw-head'); const badge = document.querySelector('.cw-demo'); const title = document.querySelector('.cw-id b');
    const btns = [...document.querySelectorAll('.cw-head-r button')].filter(vis);
    const back = document.querySelector('.coach-page-back');
    const items = [...btns, ...(vis(badge) ? [badge] : []), title, ...(back && vis(back) ? [back] : [])].filter(Boolean);
    const overlaps = [];
    for (let i = 0; i < items.length; i++) for (let j = i + 1; j < items.length; j++) {
      const a = r(items[i]), b = r(items[j]);
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push(`${items[i].className}|${items[j].className}`);
    }
    const lh = parseFloat(getComputedStyle(badge).lineHeight) || 14;
    return { head: r(head).height, badgeH: r(badge).height, lh, titleH: r(title).height, small: btns.filter((b) => r(b).width < 43.5 || r(b).height < 43.5).map((b) => `${b.className}:${Math.round(r(b).width)}x${Math.round(r(b).height)}`), overlaps, overflow: document.documentElement.scrollWidth - innerWidth, badgeText: badge.innerText };
  });
  const tag = `${locale} ${w}${stress ? ' x1.5' : ''}`;
  if (!stress) heights.add(Math.round(m.head));
  if (m.head > 80 * (stress ? 1.5 : 1) + 0.5) fails.push(`${tag}: cabecera ${Math.round(m.head)} px`);
  if (m.badgeH > m.lh * 1.9 + 4) fails.push(`${tag}: chapa en varias líneas (${m.badgeH.toFixed(1)} px) «${m.badgeText}»`);
  if (m.titleH > 28 * (stress ? 1.5 : 1)) fails.push(`${tag}: título en varias líneas (${m.titleH.toFixed(1)} px)`);
  if (m.overlaps.length) fails.push(`${tag}: solapes ${m.overlaps.join(', ')}`);
  if (m.small.length) fails.push(`${tag}: objetivos < 44 px ${m.small.join(', ')}`);
  if (m.overflow > 0) fails.push(`${tag}: desborde horizontal ${m.overflow}px`);
  if (process.env.SHOTS && !stress) await page.screenshot({ path: `${process.env.SHOTS}/${locale}-${w}.png`, clip: { x: 0, y: 0, width: w, height: 160 } });
  await ctx.close();
}
await browser.close(); server.close();
console.log(`alturas de cabecera vistas (sin esfuerzo): ${[...heights].sort().join(', ')} px`);
if (fails.length) { console.error(fails.join('\n')); process.exit(1); }
console.log('cabecera de /coach: OK (13 idiomas x 3 anchos x 2)');
