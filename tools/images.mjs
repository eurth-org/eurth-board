// Draws the sharing card (src/og.png, 1200 x 630) and the home-screen icon
// (src/apple-touch-icon.png, 180 x 180) in headless Chrome. Run after changing page/icon.svg.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { chromium } from 'playwright';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(path.join(root, 'package.json'));
const fontDir = path.join(path.dirname(require.resolve('@fontsource/barlow-condensed/package.json')), 'files');
const font = (w) => fs.readFileSync(path.join(fontDir, `barlow-condensed-latin-${w}-normal.woff2`)).toString('base64');
const icon = fs.readFileSync(path.join(root, 'page/icon.svg'), 'utf8');
const sized = (s) => icon.replace('<svg ', `<svg width="${s}" height="${s}" `);

// An anonymous chart for the card: weekly points climbing, no numbers, so it never goes stale.
const pts = [18, 22, 21, 27, 31, 30, 36, 41, 39, 47, 52, 58, 63];
const W = 500, H = 300, pad = 28;
const x = (i) => pad + (i / (pts.length - 1)) * (W - 2 * pad);
const y = (v) => H - pad - (v / 70) * (H - 2 * pad);
const line = pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v).toFixed(1)}`).join('');
const area = `${line}L${x(pts.length - 1)},${H - pad}L${x(0)},${H - pad}Z`;
const second = pts.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(v * 0.55 + 6).toFixed(1)}`).join('');
const grid = [0.25, 0.5, 0.75].map((f) => `<line x1="${pad}" x2="${W - pad}" y1="${pad + f * (H - 2 * pad)}" y2="${pad + f * (H - 2 * pad)}" stroke="#e9e9e9" stroke-width="2"/>`).join('');
const chart = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${grid}<line x1="${pad}" x2="${W - pad}" y1="${H - pad}" y2="${H - pad}" stroke="#222" stroke-width="3"/><path d="${area}" fill="#2698d4" fill-opacity=".18"/><path d="${second}" fill="none" stroke="#222" stroke-width="4" stroke-linejoin="round" stroke-dasharray="2 9" stroke-linecap="round"/><path d="${line}" fill="none" stroke="#2698d4" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((v, i) => `<circle cx="${x(i)}" cy="${y(v)}" r="${i === pts.length - 1 ? 12 : 6}" fill="${i === pts.length - 1 ? '#2698d4' : '#fff'}" stroke="#2698d4" stroke-width="${i === pts.length - 1 ? 0 : 4}"/>`).join('')}<circle cx="${x(pts.length - 1)}" cy="${y(pts[pts.length - 1])}" r="22" fill="none" stroke="#2698d4" stroke-width="3" stroke-opacity=".35"/></svg>`;
const card = `<!doctype html><html><head><style>
@font-face{font-family:B;font-weight:600;src:url(data:font/woff2;base64,${font(600)})}
@font-face{font-family:B;font-weight:700;src:url(data:font/woff2;base64,${font(700)})}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#ffd100;color:#222;font-family:B,sans-serif;display:grid;grid-template-columns:520px 1fr;gap:56px;padding:64px;overflow:hidden;align-items:center}
.l{display:flex;flex-direction:column;justify-content:center;gap:22px}
h1{font-size:124px;line-height:.9;font-weight:700;letter-spacing:-.01em}
p{font-size:42px;font-weight:600;line-height:1.1;text-wrap:balance}
.pill{align-self:flex-start;margin-top:10px;background:#2698d4;color:#fff;font-size:36px;font-weight:700;padding:12px 30px;border-radius:999px;border:4px solid #fff}
.chart{background:#fff;border-radius:22px;box-shadow:0 0 10px rgba(0,0,0,.2);padding:20px;display:grid;place-items:center}
</style></head><body>
<div class="l">${sized(132)}<h1>Community Board</h1><p>Eurth's numbers, every week.</p><span class="pill">board.eurth.org</span></div>
<div class="chart">${chart}</div>
</body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(card);
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(root, 'src/og.png') });
const p2 = await browser.newPage({ viewport: { width: 180, height: 180 } });
await p2.setContent(`<body style="margin:0;background:#ffd100">${sized(180).replace('rx="14"', 'rx="0"')}</body>`);
await p2.screenshot({ path: path.join(root, 'src/apple-touch-icon.png') });
// Android and installed apps: full-bleed yellow, the figure inside the maskable safe zone.
for (const s of [192, 512]) {
  const p3 = await browser.newPage({ viewport: { width: s, height: s } });
  await p3.setContent(`<body style="margin:0;background:#ffd100;display:grid;place-items:center;height:${s}px">${sized(Math.round(s * 0.8)).replace('rx="14"', 'rx="0"')}</body>`);
  await p3.screenshot({ path: path.join(root, `src/icon-${s}.png`) });
}
// Favicons: the rounded icon on a clear background, as PNGs and one .ico holding 16, 32 and 48.
const fav = {};
for (const s of [16, 32, 48, 180]) {
  const p4 = await browser.newPage({ viewport: { width: s, height: s } });
  await p4.setContent(`<body style="margin:0;background:transparent">${sized(s)}</body>`);
  fav[s] = await p4.screenshot({ omitBackground: true });
}
fs.writeFileSync(path.join(root, 'src/favicon-32.png'), fav[32]);
const sizes = [16, 32, 48];
const head = Buffer.alloc(6 + 16 * sizes.length);
head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let at = head.length;
sizes.forEach((s, i) => {
  const o = 6 + 16 * i;
  head.writeUInt8(s, o); head.writeUInt8(s, o + 1); head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6);
  head.writeUInt32LE(fav[s].length, o + 8); head.writeUInt32LE(at, o + 12);
  at += fav[s].length;
});
fs.writeFileSync(path.join(root, 'src/favicon.ico'), Buffer.concat([head, ...sizes.map((s) => fav[s])]));
await browser.close();
console.log('src/og.png, src/apple-touch-icon.png, src/icon-192.png, src/icon-512.png, src/favicon-32.png and src/favicon.ico written');
