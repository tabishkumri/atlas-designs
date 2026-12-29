#!/usr/bin/env node
// Atlas brand helper. Add, remove or list brands in _core/brands.json.
//
//   node _core/build/brand.mjs add <name> --brand #rrggbb [--accent #rrggbb] [--name "Display name"]
//   node _core/build/brand.mjs remove <name>
//   node _core/build/brand.mjs list
//
// add builds both ramps (steps 50 to 950) from the two colours: the hue and chroma come from the
// colour you give, the lightness ladder is the one Brand and Accent already use, so every brand
// lands on the same contrast floors. It writes the entry, runs the build and rolls back if any
// contrast pair fails. remove deletes the entry and rebuilds. No dependencies.
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const file = path.join(root, '_core', 'brands.json');
const STEPS = ['50', '100', '200', '300', '400', '500', '600', '700', '800', '900', '950'];
const LADDER = [0.975, 0.947, 0.892, 0.806, 0.704, 0.612, 0.524, 0.445, 0.373, 0.302, 0.232];
const PROFILE = [0.087, 0.18, 0.367, 0.7, 0.9, 1.0, 0.873, 0.733, 0.62, 0.5, 0.36];

const hex2rgb = (h) => { const s = h.replace('#', ''); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16)); };
const srgb = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const lin = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.min(1, Math.max(0, v)) * 255).toString(16).padStart(2, '0')).join('');

function hexToOklch(hex) {
  const [r, g, b] = hex2rgb(hex).map(srgb);
  const l = 0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b;
  const m = 0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b;
  const s = 0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b;
  const [l1, m1, s1] = [l, m, s].map((v) => Math.cbrt(v));
  const L = 0.2104542553 * l1 + 0.793617785 * m1 - 0.0040720468 * s1;
  const A = 1.9779984951 * l1 - 2.428592205 * m1 + 0.4505937099 * s1;
  const B = 0.0259040371 * l1 + 0.7827717662 * m1 - 0.808675766 * s1;
  return [L, Math.hypot(A, B), Math.atan2(B, A)];
}

function oklchToRgb(L, C, H) {
  const a = C * Math.cos(H), b = C * Math.sin(H);
  const l1 = L + 0.3963377774 * a + 0.2158037573 * b;
  const m1 = L - 0.1055613458 * a - 0.0638541728 * b;
  const s1 = L - 0.0894841775 * a - 1.291485548 * b;
  const l = l1 ** 3, m = m1 ** 3, s = s1 ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}
const inGamut = (rgb) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);
function oklchToHex(L, maxC, H) {
  let lo = 0, hi = maxC;
  if (!inGamut(oklchToRgb(L, maxC, H))) {
    for (let i = 0; i < 24; i++) { const mid = (lo + hi) / 2; if (inGamut(oklchToRgb(L, mid, H))) lo = mid; else hi = mid; }
  } else lo = maxC;
  return toHex(oklchToRgb(L, lo, H).map(lin));
}

function ramp(baseHex, baseIndex) {
  const [, C0, H] = hexToOklch(baseHex);
  const peak = C0 / PROFILE[baseIndex];
  return Object.fromEntries(STEPS.map((s, i) => [s, { $value: oklchToHex(LADDER[i], peak * PROFILE[i], H) }]));
}

const args = process.argv.slice(2);
const cmd = args[0];
const name = args[1];
const opt = (k) => { const i = args.indexOf('--' + k); return i > -1 ? args[i + 1] : null; };
const brands = JSON.parse(fs.readFileSync(file, 'utf8'));
const runBuild = () => execFileSync(process.execPath, [path.join(root, '_core', 'build', 'build.mjs')], { cwd: root, stdio: 'pipe' }).toString();
const valid = (n) => n && /^[a-z][a-z0-9-]*$/.test(n);

if (cmd === 'list') {
  for (const k of Object.keys(brands)) if (!k.startsWith('$') && !k.startsWith('_')) console.log(`${k}${brands[k] === brands.default ? ' (default)' : ''}`);
} else if (cmd === 'add') {
  const brand = opt('brand'), accent = opt('accent');
  const hexOk = (h) => /^#[0-9a-f]{6}$/i.test(h || '');
  if (!valid(name)) { console.error('Give a brand name: lower case letters, digits and hyphens.'); process.exit(1); }
  if (name === 'default' || Object.prototype.hasOwnProperty.call(brands, name)) { console.error(`A brand named ${name} already exists.`); process.exit(1); }
  if (!hexOk(brand)) { console.error('Give the brand colour: --brand #rrggbb (the colour of your primary button).'); process.exit(1); }
  if (accent && !hexOk(accent)) { console.error('Give the accent colour as --accent #rrggbb, or leave it out to keep the default structure.'); process.exit(1); }
  const entry = { name: (opt('name') || name.charAt(0).toUpperCase() + name.slice(1)), $description: `${name}: added with node _core/build/brand.mjs on ${new Date().toISOString().slice(0, 10)}.`, color: { brand: ramp(brand, 7) } };
  if (accent) entry.color.accent = ramp(accent, 9);
  const before = fs.readFileSync(file, 'utf8');
  const next = { ...brands, [name]: entry };
  fs.writeFileSync(file, JSON.stringify(next, null, 2) + '\n');
  try { runBuild(); console.log(`Added brand ${name}: brand from ${brand}${accent ? ', accent from ' + accent : ''}. Set data-brand="${name}" beside data-theme.`); }
  catch (e) { fs.writeFileSync(file, before); console.error('Not added: the build rejected it.'); console.error((e.stderr || e.stdout || '').toString().trim().split('\n').filter((l) => l.startsWith('error')).join('\n') || e.message); process.exit(1); }
} else if (cmd === 'remove') {
  if (!valid(name) || !Object.prototype.hasOwnProperty.call(brands, name)) { console.error('Name the brand to remove: node _core/build/brand.mjs remove <name>'); process.exit(1); }
  if (name === 'default') { console.error('The default brand cannot be removed.'); process.exit(1); }
  const before = fs.readFileSync(file, 'utf8');
  delete brands[name];
  fs.writeFileSync(file, JSON.stringify(brands, null, 2) + '\n');
  try { runBuild(); console.log(`Removed brand ${name} and rebuilt.`); }
  catch (e) { fs.writeFileSync(file, before); console.error('Not removed: the build failed afterwards.'); process.exit(1); }
} else {
  console.log('node _core/build/brand.mjs add <name> --brand #rrggbb [--accent #rrggbb]\nnode _core/build/brand.mjs remove <name>\nnode _core/build/brand.mjs list');
}
