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

const rows = [
  ['EU 001', 'Forum'],
  ['NS 010', 'NationStates'],
  ['DC 020', 'Discord'],
  ['RD 030', 'Reddit'],
  ['PT 050', 'Patreon'],
];
const card = `<!doctype html><html><head><style>
@font-face{font-family:B;font-weight:600;src:url(data:font/woff2;base64,${font(600)})}
@font-face{font-family:B;font-weight:700;src:url(data:font/woff2;base64,${font(700)})}
*{box-sizing:border-box;margin:0}
body{width:1200px;height:630px;background:#ffd100;color:#222;font-family:B,sans-serif;display:grid;grid-template-columns:540px 1fr;gap:48px;padding:64px;overflow:hidden}
.l{display:flex;flex-direction:column;justify-content:center;gap:22px}
h1{font-size:124px;line-height:.9;font-weight:700;letter-spacing:-.01em}
p{font-size:42px;font-weight:600;line-height:1.1}
.pill{align-self:flex-start;margin-top:10px;background:#2698d4;color:#fff;font-size:36px;font-weight:700;padding:12px 30px;border-radius:999px;border:4px solid #fff}
.board{align-self:center;background:#030303;border-radius:18px;overflow:hidden;box-shadow:0 0 10px rgba(0,0,0,.2)}
.bh{background:#2698d4;color:#fff;font-size:34px;font-weight:700;padding:12px 24px;display:flex;justify-content:space-between}
.r{display:grid;grid-template-columns:96px 1fr auto;white-space:nowrap;gap:16px;align-items:center;padding:14px 24px;border-top:2px solid #1f2326;font-size:32px;font-weight:600;color:#fcf6e1}
.c{color:#ffd100;font-weight:700}
.s{display:flex;gap:3px}.s i{width:22px;height:36px;border-radius:3px;background:linear-gradient(#2a2d31 0 49%,#030303 49% 51%,#1f2225 51%);color:#8fe0a4;font-style:normal;font-size:28px;font-weight:700;display:grid;place-items:center}
</style></head><body>
<div class="l">${sized(132)}<h1>Eurth Board</h1><p>The community's numbers,<br>every week.</p><span class="pill">board.eurth.org</span></div>
<div class="board"><div class="bh"><span>Arrivals</span><span>Every Monday</span></div>
${rows.map(([c, n]) => `<div class="r"><span class="c">${c}</span><span>${n}</span><span class="s">${[...'ON TIME'].map((ch) => `<i>${ch === ' ' ? '' : ch}</i>`).join('')}</span></div>`).join('')}
</div></body></html>`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
await page.setContent(card);
await page.waitForTimeout(300);
await page.screenshot({ path: path.join(root, 'src/og.png') });
const p2 = await browser.newPage({ viewport: { width: 180, height: 180 } });
await p2.setContent(`<body style="margin:0;background:#ffd100">${sized(180).replace('rx="14"', 'rx="0"')}</body>`);
await p2.screenshot({ path: path.join(root, 'src/apple-touch-icon.png') });
await browser.close();
console.log('src/og.png and src/apple-touch-icon.png written');
