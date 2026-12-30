#!/usr/bin/env node
/**
 * Atlas visual regression check.
 *
 * Captures the first screen (1280x640 desktop, 390x640 mobile) of key routes in Chromium (reduced motion, fonts loaded) and
 * compares each with its committed baseline in visual-baselines/ (outside the kit). The compare
 * averages 4x4 pixel blocks first so platform font antialiasing does not raise false alarms, then
 * fails a route whose blocks differ beyond the threshold. Baselines are updated only with --update.
 *
 * Full-page checks: a second set captures the WHOLE page (Home, Components, Foundations and one
 * component page: button) at desktop and mobile, light and dark, saved in visual-baselines/full/,
 * so whole-page layout, page length and content far below the fold are compared too.
 *
 *   node _core/proofs/visual.mjs                 # compare first screen and full page against visual-baselines/
 *   node _core/proofs/visual.mjs --update        # rewrite the baselines (first screen and full page)
 *   node _core/proofs/visual.mjs --full          # only the full-page checks
 *   node _core/proofs/visual.mjs --full --update # rewrite only the full-page baselines
 *   node _core/proofs/visual.mjs --browser chromium --routes button,card
 *   node _core/proofs/visual.mjs --threshold 0.02
 *
 * Exit codes: 0 clean, 1 visual difference or missing baseline, 2 Playwright missing.
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const data = fs.readFileSync(path.join(root, '_core/atlas.data.js'), 'utf8');
const D = JSON.parse(data.slice(data.indexOf('window.ATLAS_DATA = ') + 19, data.lastIndexOf(';')));
const specNames = new Set(D.specs.map((s) => s.name));

const PAGE_ROUTES = ['overview', 'foundations', 'components', 'accessibility'];
const KEY_ROUTES = [...D.specs.filter((s) => s.type === 'component').map((s) => s.name), ...PAGE_ROUTES];
const FULL_ROUTES = ['overview', 'components', 'foundations', 'button'];
const VIEWS = [
  { key: '1280-light', width: 1280, height: 640, theme: 'light' },
  { key: '1280-dark', width: 1280, height: 640, theme: 'dark' },
  { key: '390-light', width: 390, height: 640, theme: 'light' },
  { key: '390-dark', width: 390, height: 640, theme: 'dark' },
];
const arg = (name, def) => { const i = process.argv.indexOf(name); return i > -1 && process.argv[i + 1] ? process.argv[i + 1] : def; };
const browserName = ['chromium', 'firefox', 'webkit'].includes(arg('--browser', 'chromium')) ? arg('--browser', 'chromium') : 'chromium';
const update = process.argv.includes('--update');
const fullOnly = process.argv.includes('--full');
const threshold = Number(arg('--threshold', '0.02'));
const routesArg = arg('--routes', null);
const chosen = routesArg ? routesArg.split(',').map((s) => s.trim()).filter(Boolean) : (fullOnly ? FULL_ROUTES : KEY_ROUTES);
for (const r of chosen) if (!PAGE_ROUTES.includes(r) && !specNames.has(r)) { console.error(`Unknown route: ${r}`); process.exit(1); }
const fullChosen = chosen.filter((r) => FULL_ROUTES.includes(r));
const hashFor = (r) => (PAGE_ROUTES.includes(r) ? `#${r}` : `#c/${r}`);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.jpg': 'image/jpeg', '.woff2': 'font/woff2', '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
};
const server = http.createServer((req, res) => {
  const rel = decodeURIComponent((req.url || '/').split('?')[0]);
  const file = path.join(root, rel === '/' ? 'index.html' : rel);
  if (!file.startsWith(root) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    res.writeHead(404, { 'content-type': 'text/plain' }); res.end('not found'); return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream' });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const base = `http://127.0.0.1:${server.address().port}/index.html`;

const playwright = await import('playwright').catch(() => null);
if (!playwright) {
  console.error(`Playwright is not installed. Run: npm i -D playwright && npx playwright install ${browserName}`);
  server.close();
  process.exit(2);
}

// Minimal PNG reader: 8-bit non-interlaced grayscale, gray+alpha, RGB or RGBA (what Playwright writes).
function decodePng(buf) {
  if (buf.readUInt32BE(0) !== 0x89504e47) throw new Error('not a PNG');
  let off = 8, width = 0, height = 0, bitDepth = 0, colorType = 0, interlace = 0;
  const idat = [];
  while (off < buf.length) {
    const len = buf.readUInt32BE(off);
    const type = buf.toString('ascii', off + 4, off + 8);
    const body = buf.subarray(off + 8, off + 8 + len);
    if (type === 'IHDR') {
      width = body.readUInt32BE(0); height = body.readUInt32BE(4); bitDepth = body[8]; colorType = body[9]; interlace = body[12];
    } else if (type === 'IDAT') idat.push(body);
    else if (type === 'IEND') break;
    off += 12 + len;
  }
  if (bitDepth !== 8 || interlace !== 0 || ![0, 2, 4, 6].includes(colorType)) throw new Error(`unsupported PNG (depth ${bitDepth}, type ${colorType}, interlace ${interlace})`);
  const bpp = { 0: 1, 2: 3, 4: 2, 6: 4 }[colorType];
  const raw = zlib.inflateSync(Buffer.concat(idat));
  const stride = width * bpp;
  const out = new Uint8Array(width * height * 4);
  let prev = new Uint8Array(stride);
  let pos = 0;
  for (let y = 0; y < height; y++) {
    const filter = raw[pos++];
    const line = new Uint8Array(stride);
    for (let x = 0; x < stride; x++) {
      const rawByte = raw[pos++];
      const a = x >= bpp ? line[x - bpp] : 0;
      const b = prev[x];
      const c = x >= bpp ? prev[x - bpp] : 0;
      let val;
      if (filter === 0) val = rawByte;
      else if (filter === 1) val = rawByte + a;
      else if (filter === 2) val = rawByte + b;
      else if (filter === 3) val = rawByte + ((a + b) >> 1);
      else if (filter === 4) {
        const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c);
        val = rawByte + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c);
      } else throw new Error(`bad PNG filter ${filter}`);
      line[x] = val & 0xff;
    }
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      if (colorType === 6) { out[o] = line[x * 4]; out[o + 1] = line[x * 4 + 1]; out[o + 2] = line[x * 4 + 2]; out[o + 3] = line[x * 4 + 3]; }
      else if (colorType === 2) { out[o] = line[x * 3]; out[o + 1] = line[x * 3 + 1]; out[o + 2] = line[x * 3 + 2]; out[o + 3] = 255; }
      else if (colorType === 4) { out[o] = out[o + 1] = out[o + 2] = line[x * 2]; out[o + 3] = line[x * 2 + 1]; }
      else { out[o] = out[o + 1] = out[o + 2] = line[x]; out[o + 3] = 255; }
    }
    prev = line;
  }
  return { width, height, rgba: out };
}

function blockStats(img, block = 4) {
  const bw = Math.floor(img.width / block), bh = Math.floor(img.height / block);
  const out = new Float32Array(bw * bh * 4);
  for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
    const sum = [0, 0, 0, 0];
    for (let y = 0; y < block; y++) for (let x = 0; x < block; x++) {
      const o = ((by * block + y) * img.width + (bx * block + x)) * 4;
      for (let c = 0; c < 4; c++) sum[c] += img.rgba[o + c];
    }
    const k = (by * bw + bx) * 4;
    const n = block * block;
    for (let c = 0; c < 4; c++) out[k + c] = sum[c] / n;
  }
  return { bw, bh, data: out };
}

function comparePng(aBuf, bBuf, block = 4) {
  const a = blockStats(decodePng(aBuf), block), b = blockStats(decodePng(bBuf), block);
  if (a.bw !== b.bw || a.bh !== b.bh) return { mismatch: 1, blocks: a.bw * a.bh, diff: -1, sizeDiff: true };
  let diff = 0;
  const total = a.bw * a.bh;
  for (let i = 0; i < total; i++) {
    const k = i * 4;
    if (Math.abs(a.data[k] - b.data[k]) > 24 || Math.abs(a.data[k + 1] - b.data[k + 1]) > 24 || Math.abs(a.data[k + 2] - b.data[k + 2]) > 24 || Math.abs(a.data[k + 3] - b.data[k + 3]) > 24) diff += 1;
  }
  return { mismatch: diff / total, blocks: total, diff, sizeDiff: false };
}

const dir = path.join(root, 'visual-baselines');
const fullDir = path.join(dir, 'full');
if (update) { fs.mkdirSync(dir, { recursive: true }); fs.mkdirSync(fullDir, { recursive: true }); }
// Headless Chromium's GPU helper process can exit on macOS (exit code 5) and take the browser down on the first
// navigation; --in-process-gpu keeps the GPU in the browser process, which avoids it.
let browser;
if (browserName === 'chromium') browser = await playwright.chromium.launch({ args: ['--in-process-gpu'] });
else browser = await playwright[browserName].launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 640 }, reducedMotion: 'reduce', deviceScaleFactor: 1 });
const page = await ctx.newPage();
const jobs = fullOnly ? [] : chosen.flatMap((route) => VIEWS.map((view) => ({ route, ...view, name: route + '-' + view.key })));
const fullJobs = fullChosen.flatMap((route) => VIEWS.map((view) => ({ route, ...view, name: route + '-' + view.key })));
const failures = [];
for (const route of fullOnly ? [] : chosen) {
  await page.setViewportSize({ width: 1280, height: 640 });
  await page.goto(`${base}${hashFor(route)}`, { waitUntil: 'load' });
  await page.waitForTimeout(150);
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(100);
  for (const view of VIEWS) {
    await page.setViewportSize({ width: view.width, height: view.height });
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), view.theme);
    await page.waitForTimeout(view.width === 390 ? 90 : 60);
    const shot = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', fullPage: false });
    const name = route + '-' + view.key;
    const file = path.join(dir, name + '.png');
    if (update) { fs.writeFileSync(file, shot); continue; }
    if (!fs.existsSync(file)) { failures.push(`${name}: missing baseline visual-baselines/${name}.png (run node _core/proofs/visual.mjs --update)`); continue; }
    const res = comparePng(shot, fs.readFileSync(file));
    if (res.sizeDiff) failures.push(`${name}: screenshot size differs from baseline`);
    else if (res.mismatch > threshold) failures.push(`${name}: ${(res.mismatch * 100).toFixed(2)}% of blocks differ (${res.diff}/${res.blocks}), threshold ${(threshold * 100).toFixed(2)}%`);
    else console.log(`ok ${name} (${(res.mismatch * 100).toFixed(2)}% diff)`);
  }
}
// Full-page checks: the whole page, below the fold included (Home, Components, Foundations, button page).
for (const route of fullChosen) {
  await page.setViewportSize({ width: 1280, height: 640 });
  // Fresh document per route: a hash-only goto is a same-document navigation that keeps the previous route's JS state.
  await page.goto('about:blank');
  await page.goto(`${base}${hashFor(route)}`, { waitUntil: 'load' });
  await page.waitForTimeout(200);
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(120);
  for (const view of VIEWS) {
    await page.setViewportSize({ width: view.width, height: view.height });
    await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), view.theme);
    await page.waitForTimeout(view.width === 390 ? 120 : 80);
    const shot = await page.screenshot({ type: 'png', animations: 'disabled', caret: 'hide', fullPage: true });
    const name = 'full/' + route + '-' + view.key;
    const file = path.join(fullDir, route + '-' + view.key + '.png');
    if (update) { fs.writeFileSync(file, shot); continue; }
    if (!fs.existsSync(file)) { failures.push(`${name}: missing baseline visual-baselines/${name}.png (run node _core/proofs/visual.mjs --full --update)`); continue; }
    const res = comparePng(shot, fs.readFileSync(file));
    if (res.sizeDiff) failures.push(`${name}: full-page screenshot size differs from baseline`);
    else if (res.mismatch > threshold) failures.push(`${name}: ${(res.mismatch * 100).toFixed(2)}% of blocks differ (${res.diff}/${res.blocks}), threshold ${(threshold * 100).toFixed(2)}%`);
    else console.log(`ok ${name} (${(res.mismatch * 100).toFixed(2)}% diff)`);
  }
}
await browser.close();
server.close();
if (update) {
  if (!routesArg && !fullOnly) { const keep = new Set(jobs.map((j) => j.name + '.png')); for (const f of fs.readdirSync(dir)) if (f.endsWith('.png') && !keep.has(f)) fs.unlinkSync(path.join(dir, f)); }
  if (!routesArg) { const keepFull = new Set(fullJobs.map((j) => j.name + '.png')); for (const f of fs.readdirSync(fullDir)) if (f.endsWith('.png') && !keepFull.has(f)) fs.unlinkSync(path.join(fullDir, f)); }
  console.log(`\nWrote ${jobs.length} first-screen and ${fullJobs.length} full-page baseline(s) to visual-baselines/.`);
  process.exit(0);
}
if (failures.length) {
  for (const f of failures) console.log(`FAIL ${f}`);
  console.log(`\n${failures.length} of ${jobs.length + fullJobs.length} screenshot(s) differ from their visual baseline.`);
  process.exit(1);
}
console.log(`\n${jobs.length} first-screen and ${fullJobs.length} full-page baselines match their visual baselines.`);
