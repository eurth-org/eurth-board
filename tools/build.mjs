// Builds src/index.html from page/board.src.html: the @eurth/style stylesheet, the board's
// script, every Font Awesome and line-md icon it names, its own mark and the Barlow Condensed
// flaps font are all built in, so the page makes no request to any other address.
// The Worker fills /*__BOARD_DATA__*/null with this moment's numbers on every request.
//
//   npm run build            -> src/index.html
//   npm run build -- --mock  -> also dist/mock.html, the claude.ai preview with data from /api/board
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const require = createRequire(path.join(root, 'package.json'));
const read = (p) => fs.readFileSync(p, 'utf8');
const styleDir = process.env.EURTH_STYLE_DIR || path.dirname(require.resolve('@eurth/style/package.json'));
const fas = require('@fortawesome/free-solid-svg-icons');
const fab = require('@fortawesome/free-brands-svg-icons');
const fontDir = path.join(path.dirname(require.resolve('@fontsource/barlow-condensed/package.json')), 'files');

const tpl = read(path.join(root, 'page/board.src.html'));
const js = read(path.join(root, 'page/board.js'));
const icon = read(path.join(root, 'page/icon.svg')).trim();
const yurt = read(path.join(styleDir, 'src/assets/eurth-yurt-circle.svg')).trim();
const css = read(path.join(styleDir, 'dist/eurth.css'));
const LINE = await import(pathToFileURL(path.join(styleDir, 'src/line.js')).href);
// The Deluminator's own drawn icons (sun, moon, auto), taken from @eurth/style's component.
const delumSrc = read(path.join(styleDir, 'src/components/Deluminator.svelte'));
const delum = Object.fromEntries(['sun', 'moon', 'auto'].map((n) => {
  const m = delumSrc.match(new RegExp(`const ${n} =\\s*'([^']+)'`));
  if (!m) throw new Error(`Deluminator icon not found: ${n}`);
  return [n, m[1]];
}));
// Every Eurth tool with its launch date. The Worker shows only the launched ones, at request time.
fs.copyFileSync(path.join(styleDir, 'tools.json'), path.join(root, 'src/tools.json'));

const keys = [...new Set((tpl + js).match(/\b(fa|fab|ln):[a-zA-Z0-9]+/g))];
const icons = {};
const missing = [];
const faSvg = (d) => {
  const [w, h, , , p] = d.icon;
  return `<svg viewBox="0 0 ${w} ${h}">${(Array.isArray(p) ? p : [p]).map((x) => `<path fill="currentColor" d="${x}"/>`).join('')}</svg>`;
};
for (const k of keys) {
  const [set, n] = k.split(':');
  const cap = n[0].toUpperCase() + n.slice(1);
  if (set === 'fa' || set === 'fab') {
    const d = (set === 'fa' ? fas : fab)['fa' + cap];
    d ? (icons[k] = faSvg(d)) : missing.push(k);
  } else {
    // Two drawings per icon, as @eurth/style's Line component: one that draws itself and the
    // finished one for reduced motion. Q0Q in the ids becomes a number per copy in the page.
    const def = LINE[`line${cap}`];
    def ? (icons[k] = LINE.lineSvg(def, 'Q0Q')) : missing.push(k);
  }
}
if (missing.length) throw new Error(`Icons not found: ${missing.join(', ')}`);

const font = (w) => fs.readFileSync(path.join(fontDir, `barlow-condensed-latin-${w}-normal.woff2`)).toString('base64');
const out = tpl
  .replace('/*__EURTH_CSS__*/', () => css)
  .replaceAll('__ICON__', () => icon)
  .replaceAll('__YURT__', () => yurt)
  .replace('__FONT600__', () => font(600))
  .replace('__FONT700__', () => font(700))
  .replace('/*__BOARD_JS__*/', () => js.replace('__ICONS__', () => JSON.stringify(icons).replace(/</g, '\\u003c')).replace('__DELUM__', () => JSON.stringify(delum).replace(/</g, '\\u003c')));
fs.writeFileSync(path.join(root, 'src/index.html'), out);
fs.writeFileSync(path.join(root, 'src/icon.svg'), icon);
console.log(`src/index.html: ${keys.length} icons, ${Math.round(out.length / 1024)} KB`);

if (process.argv.includes('--mock')) {
  // The claude.ai preview: no <html>/<head>/<body> (the preview adds its own), data baked in.
  const from = process.argv[process.argv.indexOf('--mock') + 1];
  const data = from && !from.startsWith('-') ? read(from) : await (await fetch('https://board.eurth.org/api/board')).text();
  const head = out.slice(out.indexOf('<style>'), out.indexOf('</head>'));
  const body = out.slice(out.indexOf('<body>') + 6, out.indexOf('</body>'));
  const mock = `<title>Community Board</title>\n<meta name="claude:viewport-fit-sides" content="cover">\n${head}${body}`
    .replace('/*__BOARD_DATA__*/null', () => data.replace(/</g, '\\u003c'));
  fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
  fs.writeFileSync(path.join(root, 'dist/mock.html'), mock);
  console.log('dist/mock.html written');
}
