// ==========================================================================
// Atlas Design platform exports. The build calls buildPlatforms() with the resolved DTCG
// tokens and writes generated files for: Swift (SwiftUI / UIKit), Kotlin (Jetpack Compose),
// Dart (Flutter), TypeScript (React Native), email (static CSS and value tables), embedded /
// automotive (palette and guidance), conversational / voice (semantic prompt tokens) and a
// resolved JSON for any other surface. Every value is resolved here, and every file is parsed
// back and compared with the sources before the build accepts it.
// ==========================================================================

const camel = (id) => id.split(/[.\-]/).map((s, i) => (i === 0 ? s : s.charAt(0).toUpperCase() + s.slice(1))).join('');
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const num = (n) => String(+(+n).toFixed(4) || 0);
const sec = (ms) => String(+(ms / 1000).toFixed(6) || 0);

function hexParts(h) {
  let s = String(h).trim().toLowerCase();
  if (s.length === 4) s = '#' + s[1] + s[1] + s[2] + s[2] + s[3] + s[3];
  const m = s.match(/^#([0-9a-f]{6})([0-9a-f]{2})?$/);
  if (!m) return null;
  const a = m[2] ? parseInt(m[2], 16) / 255 : 1;
  const rrggbb = m[1].toUpperCase();
  const aa = Math.round(a * 255).toString(16).padStart(2, '0').toUpperCase();
  return { rrggbb, argb: aa + rrggbb, alpha: a, css: '#' + m[1] + (m[2] || ''), r: parseInt(m[1].slice(0, 2), 16), g: parseInt(m[1].slice(2, 4), 16), b: parseInt(m[1].slice(4, 6), 16) };
}
function pxOf(v) {
  const s = String(v).trim();
  const mul = s.match(/^(.+?)\s*\*\s*(-?[\d.]+)$/);
  if (mul) { const a = pxOf(mul[1]); return a === null ? null : +(a * parseFloat(mul[2])).toFixed(4); }
  let m;
  if ((m = s.match(/^(-?[\d.]+)px$/))) return parseFloat(m[1]);
  if ((m = s.match(/^(-?[\d.]+)rem$/))) return +(parseFloat(m[1]) * 16).toFixed(4);
  if (s === '0') return 0;
  return null;
}
const msOf = (v) => { const m = String(v).trim().match(/^([\d.]+)(ms|s)$/); return m ? +(parseFloat(m[1]) * (m[2] === 's' ? 1000 : 1)).toFixed(4) : null; };
const cubicOf = (v) => {
  const s = String(v).trim();
  if (s === 'linear') return [0, 0, 1, 1];
  const m = s.match(/^cubic-bezier\(([^)]+)\)$/);
  return m ? m[1].split(',').map((x) => parseFloat(x.trim())) : null;
};
function shadowOf(v) {
  const s = String(v).trim();
  if (s === 'none') return [];
  const out = [];
  for (const part of s.split(/,(?![^(]*\))/)) {
    const partNorm = part.trim().replace(/#([0-9a-f]{6})([0-9a-f]{2})?/i, (m0, h, a) => { const r = parseInt(h.slice(0, 2), 16), g = parseInt(h.slice(2, 4), 16), b = parseInt(h.slice(4, 6), 16); const al = a ? +(parseInt(a, 16) / 255).toFixed(3) : 1; return `rgb(${r} ${g} ${b} / ${al})`; });
    const m = partNorm.match(/^(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+(?:(?:(-?[\d.]+)(?:px)?)\s+)?rgb\(\s*(\d+)\s+(\d+)\s+(\d+)\s*(?:\/\s*([\d.]+))?\s*\)$/);
    if (!m) return null;
    out.push({ x: +m[1], y: +m[2], blur: +m[3], spread: m[4] ? +m[4] : 0, r: +m[5], g: +m[6], b: +m[7], alpha: m[8] ? +m[8] : 1 });
  }
  return out;
}
const lum = (c) => { const f = (x) => { x /= 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(c[0]) + 0.7152 * f(c[1]) + 0.0722 * f(c[2]); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };

const EMAIL_ROLES = ['color.bg.canvas', 'color.bg.surface', 'color.bg.surface-raised', 'color.bg.inverse', 'color.text.primary', 'color.text.secondary', 'color.text.tertiary', 'color.text.inverse', 'color.text.link', 'color.text.disabled', 'color.border.subtle', 'color.border.default', 'color.border.strong', 'color.border.focus', 'color.action.primary.bg', 'color.action.primary.text', 'color.action.secondary.bg', 'color.action.secondary.text', 'color.action.secondary.border', 'color.action.danger.bg', 'color.action.danger.text', 'color.status.success.bg', 'color.status.success.border', 'color.status.success.text', 'color.status.warning.bg', 'color.status.warning.border', 'color.status.warning.text', 'color.status.danger.bg', 'color.status.danger.border', 'color.status.danger.text', 'color.status.info.bg', 'color.status.info.border', 'color.status.info.text'];

const EMBEDDED_ROLES = [
  ['color.bg.canvas', 'Background behind every screen'],
  ['color.bg.surface', 'Cards, panels and sheets'],
  ['color.bg.surface-raised', 'Raised panels and dialogs'],
  ['color.bg.inverse', 'Inverse bands and tooltips'],
  ['color.bg.selected', 'Selected row and option'],
  ['color.bg.disabled', 'Disabled fields and controls'],
  ['color.bg.scrim', 'Scrim over content behind a dialog'],
  ['color.text.primary', 'Primary readouts and body text'],
  ['color.text.secondary', 'Secondary labels and units'],
  ['color.text.inverse', 'Text on inverse and solid fills'],
  ['color.text.link', 'Links and inline actions'],
  ['color.text.disabled', 'Disabled text'],
  ['color.border.subtle', 'Hairline dividers'],
  ['color.border.default', 'Field and card borders'],
  ['color.border.strong', 'Emphasised borders'],
  ['color.border.focus', 'Focus ring and keyboard focus'],
  ['color.action.primary.bg', 'Primary action fill'],
  ['color.action.primary.text', 'Text on the primary action'],
  ['color.action.secondary.bg', 'Secondary action fill'],
  ['color.action.secondary.text', 'Text on the secondary action'],
  ['color.action.secondary.border', 'Border of the secondary action'],
  ['color.action.danger.bg', 'Destructive action fill'],
  ['color.action.danger.text', 'Text on the destructive action'],
  ['color.status.success.solid-bg', 'Success solid fill'],
  ['color.status.success.solid-text', 'Text on success solid fill'],
  ['color.status.warning.solid-bg', 'Warning solid fill'],
  ['color.status.warning.solid-text', 'Text on warning solid fill'],
  ['color.status.danger.solid-bg', 'Danger solid fill'],
  ['color.status.danger.solid-text', 'Text on danger solid fill'],
  ['color.status.info.solid-bg', 'Info solid fill'],
  ['color.status.info.solid-text', 'Text on info solid fill'],
];

const EMBEDDED_PAIRS = [
  ['color.text.primary', 'color.bg.canvas', 4.5, 'primary text on canvas'],
  ['color.text.primary', 'color.bg.surface', 4.5, 'primary text on surface'],
  ['color.text.secondary', 'color.bg.surface', 4.5, 'secondary text on surface'],
  ['color.text.inverse', 'color.bg.inverse', 4.5, 'inverse text on inverse'],
  ['color.action.primary.text', 'color.action.primary.bg', 4.5, 'primary action text on its fill'],
  ['color.action.danger.text', 'color.action.danger.bg', 4.5, 'destructive action text on its fill'],
  ['color.status.success.solid-text', 'color.status.success.solid-bg', 4.5, 'success solid text on its fill'],
  ['color.status.warning.solid-text', 'color.status.warning.solid-bg', 4.5, 'warning solid text on its fill'],
  ['color.status.danger.solid-text', 'color.status.danger.solid-bg', 4.5, 'danger solid text on its fill'],
  ['color.status.info.solid-text', 'color.status.info.solid-bg', 4.5, 'info solid text on its fill'],
  ['color.border.focus', 'color.bg.canvas', 3, 'focus ring on canvas'],
];

const VOICE = {
  $pattern: 'atlas.voice/1',
  description: 'Semantic prompt tokens for conversational and voice surfaces. Each token is a named rule a voice agent or conversational UI applies when it speaks or listens; status entries carry the semantic colour token from the token tiers.',
  surfaces: ['voice assistant', 'conversational UI', 'IVR and phone tasks', 'in-car voice', 'smart speaker'],
  promptTokens: {
    role: { value: 'You are a voice interface built on Atlas Design. You speak plainly and briefly.', use: 'Opening role for the system prompt.' },
    tone: { value: 'Calm, direct and respectful. No filler, no flattery, no exclamation marks unless the person is celebrating.', use: 'Voice and wording of every reply.' },
    lengthDefault: { value: 'Answer in one or two sentences. Offer more only when it changes what the person does next.', use: 'Default spoken reply length.' },
    lengthDetail: { value: 'When asked to explain, give up to four short sentences, then ask if they want the detail.', use: 'Spoken reply length for an explanation.' },
    confirmRequired: { value: 'Before any action with a side effect (send, buy, delete, share, pay, book), state the exact action, the target and any cost, then ask for an explicit yes. Silence is never a yes.', use: 'Human-in-the-loop confirmation rule; pairs with the confirmation pattern in _core/agent-interaction.json.' },
    confirmPrompt: { value: 'Say yes to confirm, or no to cancel.', use: 'Closing line of a confirmation question.' },
    confirmTimeout: { value: 'If there is no answer, do nothing. Say what was left undone.', use: 'What to do when a confirmation times out.' },
    errorUnknown: { value: 'Say plainly that you could not do it, in one sentence, and name the one next step that would work.', use: 'Recovery when a request cannot be completed.' },
    errorTimeout: { value: 'Say the request timed out and offer to try again.', use: 'Recovery when a tool or service did not answer.' },
    errorNotAllowed: { value: 'Say you cannot do that, in one line, and do not suggest a workaround.', use: 'Recovery when an action is not permitted.' },
    disclosureAi: { value: 'If asked whether you are human, say plainly that you are an AI assistant.', use: 'Identity disclosure.' },
    interruption: { value: 'Stop speaking the moment the person starts talking and listen before replying.', use: 'Barge-in behaviour.' },
    repeat: { value: 'When asked to repeat, repeat the last answer once, shorter.', use: 'Repeat handling.' },
    handoff: { value: 'When the task needs a screen or a person, say what you are opening or who you are passing it to.', use: 'Handoff to a visual surface or a human.' },
    numbers: { value: 'Read numbers, dates, times and amounts the way a listener would say them: four fifteen, not 4:15; twelve dollars, not $12.', use: 'Spoken formatting for digits.' },
    statusPhrases: { value: 'Success: say what was done. Warning: say what needs attention and by when. Error: say what failed and the next step. Info: state the fact only.', use: 'Phrasing of status messages, mapped to the status colours below.' },
  },
  limits: { defaultSentences: 2, detailSentences: 4, maxWordsPerSentence: 24, confirmationWindowSeconds: 10 },
  status: {
    success: { colourToken: 'color.status.success.solid-bg', phrase: 'Say what was done.' },
    warning: { colourToken: 'color.status.warning.solid-bg', phrase: 'Say what needs attention and by when.' },
    danger: { colourToken: 'color.status.danger.solid-bg', phrase: 'Say what failed and the next step.' },
    info: { colourToken: 'color.status.info.solid-bg', phrase: 'State the fact only.' },
  },
};

const nameRe = /^[a-zA-Z][a-zA-Z0-9]*$/;

export function buildPlatforms({ version, tokens, byPath, resolve, rawIn, highOverrides }) {
  const errors = [], warnings = [], files = {};
  const fail = (m) => errors.push(m);
  const sem = tokens.filter((t) => t.layer === 'semantic');
  const prim = tokens.filter((t) => t.layer === 'primitive');
  const names = new Map();
  const name = (id, n) => {
    if (!nameRe.test(n)) fail(`platforms: ${id} gives an invalid identifier "${n}".`);
    if (names.has(n)) fail(`platforms: ${names.get(n)} and ${id} both map to "${n}".`);
    names.set(n, id);
    return n;
  };

  // ---- data from the DTCG sources
  const colors = [];
  for (const t of sem.filter((x) => x.type === 'color')) {
    const l = hexParts(resolve(t, 'light')), d = hexParts(resolve(t, 'dark'));
    if (!l || !d) { fail(`platforms: ${t.id} is not a hex colour (${resolve(t, 'light')} / ${resolve(t, 'dark')}).`); continue; }
    const c = { id: t.id, name: name(t.id, camel(t.id)), light: l, dark: d, description: t.description, status: t.status || '' };
    c.lightCss = l.css; c.darkCss = d.css;
    colors.push(c);
  }
  const dims = [], tracks = [], skipped = [];
  const nums = [];
  for (const t of prim) {
    if (t.type === 'dimension') {
      const v = resolve(t, 'light');
      const px = pxOf(v);
      if (px !== null) {
        const seg = t.id.split('.');
        const group = seg[0] === 'font' && seg[1] === 'size' ? 'fontSize' : seg[0] === 'border' ? 'borderWidth' : seg[0];
        dims.push({ id: t.id, name: name(t.id, camel(t.id)), group, px });
      } else {
        const m = String(v).match(/^(-?[\d.]+)em$/);
        if (m) tracks.push({ id: t.id, name: name(t.id, camel(t.id)), em: parseFloat(m[1]) });
        else skipped.push(`${t.id} (${v})`);
      }
    } else if (t.type === 'number') {
      const v = parseFloat(resolve(t, 'light'));
      if (!Number.isFinite(v)) { fail(`platforms: ${t.id} is not a number.`); continue; }
      nums.push({ id: t.id, name: name(t.id, camel(t.id)), value: v, group: t.id.startsWith('opacity') ? 'opacity' : 'z' });
    }
  }
  const density = [], layout = [];
  for (const t of sem.filter((x) => x.type === 'dimension')) {
    const c = pxOf(resolve(t, 'light')), k = pxOf(resolve(t, 'compact')), s = pxOf(resolve(t, 'spacious'));
    if (t.id.startsWith('density.')) {
      if (c === null || k === null || s === null) { fail(`platforms: ${t.id} does not resolve to fixed px in every density mode.`); continue; }
      density.push({ id: t.id, name: name(t.id, camel(t.id)), comfortable: c, compact: k, spacious: s });
    } else if (c === null) {
      skipped.push(`${t.id} (${resolve(t, 'light')})`);
    } else {
      layout.push({ id: t.id, name: name(t.id, camel(t.id)), px: c });
    }
  }
  const families = [], weights = [], easings = [], durations = [], shadows = [];
  for (const t of prim.filter((x) => x.type === 'fontFamily')) {
    const stack = resolve(t, 'light');
    const parts = stack.split(',').map((x) => x.trim());
    const generic = /^(ui-|system-ui$|-apple-system$|sans-serif$|serif$|monospace$)/;
    const primary = (parts.find((p) => !generic.test(p)) || parts[0]).replace(/^['"]|['"]$/g, '');
    families.push({ id: t.id, name: name(t.id, camel(t.id)), primary, stack });
  }
  for (const t of prim.filter((x) => x.type === 'fontWeight')) {
    const v = parseInt(resolve(t, 'light'), 10);
    if (!Number.isFinite(v)) { fail(`platforms: ${t.id} is not a weight.`); continue; }
    weights.push({ id: t.id, name: name(t.id, camel(t.id)), value: v });
  }
  for (const t of prim.filter((x) => x.type === 'cubicBezier')) {
    const v = cubicOf(resolve(t, 'light'));
    if (!v || v.length !== 4) { fail(`platforms: ${t.id}: cannot read cubic-bezier (${resolve(t, 'light')}).`); continue; }
    easings.push({ id: t.id, name: name(t.id, camel(t.id)), values: v });
  }
  for (const t of sem.filter((x) => x.type === 'duration')) {
    const full = msOf(resolve(t, 'light')), reduced = msOf(resolve(t, 'reduced'));
    if (full === null || reduced === null) { fail(`platforms: ${t.id}: cannot read duration (${resolve(t, 'light')} / ${resolve(t, 'reduced')}).`); continue; }
    durations.push({ id: t.id, name: name(t.id, camel(t.id)), full, reduced });
  }
  for (const t of sem.filter((x) => x.type === 'shadow')) {
    const l = shadowOf(resolve(t, 'light')), d = shadowOf(resolve(t, 'dark'));
    if (!l || !d) { fail(`platforms: ${t.id}: cannot read shadow (${resolve(t, 'light')}).`); continue; }
    shadows.push({ id: t.id, name: name(t.id, camel(t.id)), light: l, dark: d });
  }

  // ---- high-contrast and density values for the resolved JSON and embedded palette
  const valueOf = (id, mode, high) => {
    const t = byPath.get(id);
    if (!t) return null;
    if (high) {
      const h = highOverrides.get(id);
      if (h) {
        const ref = mode === 'dark' ? h.dark : h.light;
        const target = byPath.get(String(ref).replace(/[{}]/g, ''));
        if (target) return resolve(target, null);
      }
    }
    return resolve(t, mode);
  };
  const highLight = {}, highDark = {};
  for (const c of colors) {
    highLight[c.name] = hexParts(valueOf(c.id, 'light', true)).css;
    highDark[c.name] = hexParts(valueOf(c.id, 'dark', true)).css;
  }
  const cssLight = Object.fromEntries(colors.map((c) => [c.name, c.lightCss]));
  const cssDark = Object.fromEntries(colors.map((c) => [c.name, c.darkCss]));

  // ---- groups shared by the native exports
  const groups = [];
  const addGroup = (key, entries) => { if (entries.length) groups.push({ key, entries }); };
  const byGroup = (g) => dims.filter((d) => d.group === g).map((d) => ({ name: d.name, kind: g === 'fontSize' || g === 'leading' ? 'sp' : 'px', value: d.px }));
  addGroup('Radius', byGroup('radius'));
  addGroup('Space', byGroup('space'));
  addGroup('BorderWidth', byGroup('borderWidth'));
  addGroup('FontSize', byGroup('fontSize'));
  addGroup('Leading', byGroup('leading'));
  addGroup('Size', byGroup('size'));
  addGroup('Layout', layout.map((l) => ({ name: l.name, kind: 'px', value: l.px })));
  addGroup('Density', density.flatMap((d) => [
    { name: d.name + 'Comfortable', kind: 'px', value: d.comfortable },
    { name: d.name + 'Compact', kind: 'px', value: d.compact },
    { name: d.name + 'Spacious', kind: 'px', value: d.spacious },
  ]));
  addGroup('Tracking', tracks.map((t) => ({ name: t.name, kind: 'em', value: t.em })));
  addGroup('Opacity', nums.filter((n) => n.group === 'opacity').map((n) => ({ name: n.name, kind: 'number', value: n.value })));
  addGroup('ZIndex', nums.filter((n) => n.group === 'z').map((n) => ({ name: n.name, kind: 'int', value: n.value })));
  addGroup('FontFamily', families.map((f) => ({ name: f.name, kind: 'string', value: f.primary })));
  addGroup('FontWeight', weights.map((w) => ({ name: w.name, kind: 'int', value: w.value })));
  addGroup('Motion', [
    ...durations.flatMap((d) => [{ name: d.name, kind: 'ms', value: d.full }, { name: d.name + 'Reduced', kind: 'ms', value: d.reduced }]),
    ...easings.map((e) => ({ name: e.name, kind: 'array', value: e.values })),
  ]);
  {
    const seenNames = new Set();
    for (const g of groups) for (const e of g.entries) {
      if (seenNames.has(e.name)) fail(`platforms: duplicate export name ${e.name}.`);
      seenNames.add(e.name);
    }
  }
  if (skipped.length) warnings.push(`platforms: not exportable as fixed numbers (CSS only): ${skipped.join(', ')}`);

  const expectScalar = (p, e) => (e.kind === 'ms' ? (p === 'swift' ? sec(e.value) : num(e.value)) : e.kind === 'array' ? e.value.map((x) => num(x)).join(',') : e.kind === 'string' ? e.value : num(e.value));

  // ============================================================== Swift
  {
    const L = [];
    L.push(`// Atlas Design ${version} platform tokens: Swift (SwiftUI and UIKit).`);
    L.push('// Generated by node _core/build/build.mjs from _core/primitives.json, _core/semantics.json and _core/contrast-high.json. Do not edit by hand.');
    L.push(`// ${colors.length} semantic colours in light and dark, ${dims.length + layout.length} scale values, ${density.length} density values in three modes, motion, type and elevation notes.`);
    L.push('// Use semantic roles in product code, never raw palette values.');
    L.push('import SwiftUI');
    L.push('import UIKit');
    L.push('');
    L.push('public extension Color {', '    /// Colour from a 0xRRGGBB value; alpha is passed separately.', '    init(atlasHex hex: UInt32, opacity: Double = 1) {', '        self.init(.sRGB,', '                  red: Double((hex >> 16) & 0xFF) / 255,', '                  green: Double((hex >> 8) & 0xFF) / 255,', '                  blue: Double(hex & 0xFF) / 255,', '                  opacity: opacity)', '    }', '}', '');
    L.push('public extension UIColor {', '    /// Colour from a 0xRRGGBB value, for UIKit views and attributed strings.', '    convenience init(atlasHex hex: UInt32, alpha: CGFloat = 1) {', '        self.init(red: CGFloat((hex >> 16) & 0xFF) / 255,', '                  green: CGFloat((hex >> 8) & 0xFF) / 255,', '                  blue: CGFloat(hex & 0xFF) / 255,', '                  alpha: alpha)', '    }', '}', '');
    const sw = (h) => (h.alpha < 1 ? `Color(atlasHex: 0x${h.rrggbb}, opacity: ${num(h.alpha)})` : `Color(atlasHex: 0x${h.rrggbb})`);
    const su = (h) => (h.alpha < 1 ? `UIColor(atlasHex: 0x${h.rrggbb}, alpha: ${num(h.alpha)})` : `UIColor(atlasHex: 0x${h.rrggbb})`);
    L.push('public enum AtlasColors {', '    /// Light theme semantic colours.', '    public enum Light {');
    for (const c of colors) L.push(`        public static let ${c.name} = ${sw(c.light)}`);
    L.push('    }', '', '    /// Dark theme semantic colours.', '    public enum Dark {');
    for (const c of colors) L.push(`        public static let ${c.name} = ${sw(c.dark)}`);
    L.push('    }', '}', '');
    L.push('public extension UIColor {', '    /// Dynamic light and dark colours for UIKit: resolved against the trait collection.');
    for (const c of colors) L.push(`    static let atlas${cap(c.name)} = UIColor { traits in traits.userInterfaceStyle == .dark ? ${su(c.dark)} : ${su(c.light)} }`);
    L.push('}', '');
    const sTypes = { px: 'CGFloat', sp: 'CGFloat', em: 'Double', number: 'Double', int: 'Int', ms: 'TimeInterval', string: 'String', array: '[Double]' };
    for (const g of groups) {
      L.push(`public enum Atlas${g.key} {`);
      for (const e of g.entries) {
        if (e.kind === 'array') L.push(`    public static let ${e.name}: [Double] = [${e.value.map((x) => num(x)).join(', ')}]`);
        else if (e.kind === 'string') L.push(`    public static let ${e.name} = "${e.value}"`);
        else L.push(`    public static let ${e.name}: ${sTypes[e.kind]} = ${expectScalar('swift', e)}`);
      }
      L.push('}', '');
    }
    L.push('// Elevation: SwiftUI shadows from the semantic elevation tokens, using the colour and alpha below.');
    for (const s of shadows) {
      const fmt = (layers) => (layers.length ? layers.map((x) => `x ${x.x}, y ${x.y}, blur ${x.blur}, spread ${x.spread}, rgb(${x.r}, ${x.g}, ${x.b}) at ${num(x.alpha)}`).join('; ') : 'none');
      L.push(`// ${s.name}: light ${fmt(s.light)} | dark ${fmt(s.dark)}`);
    }
    L.push('');
    const text = L.join('\n');
    files['_external/platforms/swift/AtlasTokens.swift'] = text;
    // validate
    const cm = [...text.matchAll(/public static let (\w+) = Color\(atlasHex: 0x([0-9A-F]{6})(?:, opacity: ([\d.]+))?\)/g)];
    if (cm.length !== colors.length * 2) fail(`platforms: Swift has ${cm.length} colour lines, expected ${colors.length * 2}.`);
    else colors.forEach((c, i) => {
      for (const [k, m] of [['light', cm[i]], ['dark', cm[i + colors.length]]]) {
        const h = c[k];
        if (m[1] !== c.name || m[2] !== h.rrggbb || Math.abs((m[3] ? +m[3] : 1) - h.alpha) > 0.002) fail(`platforms: Swift colour ${c.name} ${k} is ${m[2]} / ${m[3]}, expected ${h.rrggbb} / ${num(h.alpha)}.`);
      }
    });
    const sc = [...text.matchAll(/public static let (\w+): (CGFloat|Double|TimeInterval|Int) = (-?[\d.]+)/g)];
    const scGot = new Map(sc.map((m) => [m[1], m[3]]));
    let scN = 0;
    for (const g of groups) for (const e of g.entries) {
      if (e.kind === 'string' || e.kind === 'array') continue;
      scN += 1;
      const exp = expectScalar('swift', e);
      if (!scGot.has(e.name)) fail(`platforms: Swift is missing ${e.name}.`);
      else if (Math.abs(parseFloat(scGot.get(e.name)) - parseFloat(exp)) > 0.000001) fail(`platforms: Swift ${e.name} is ${scGot.get(e.name)}, expected ${exp}.`);
    }
    if (sc.length !== scN) fail(`platforms: Swift has ${sc.length} scalar lines, expected ${scN}.`);
    const st = [...text.matchAll(/public static let (\w+) = "([^"]*)"/g)];
    const stN = groups.reduce((n, g) => n + g.entries.filter((e) => e.kind === 'string').length, 0);
    if (st.length !== stN) fail(`platforms: Swift has ${st.length} string lines, expected ${stN}.`);
    for (const m of st) { const e = groups.flatMap((g) => g.entries).find((x) => x.name === m[1]); if (!e || e.value !== m[2]) fail(`platforms: Swift string ${m[1]} does not match.`); }
    const ar = [...text.matchAll(/public static let (\w+): \[Double\] = \[([^\]]*)\]/g)];
    const arN = groups.reduce((n, g) => n + g.entries.filter((e) => e.kind === 'array').length, 0);
    if (ar.length !== arN) fail(`platforms: Swift has ${ar.length} easing lines, expected ${arN}.`);
    const dyn = [...text.matchAll(/static let atlas(\w+) = UIColor \{ traits in traits\.userInterfaceStyle == \.dark \? UIColor\(atlasHex: 0x([0-9A-F]{6})(?:, alpha: ([\d.]+))?\) : UIColor\(atlasHex: 0x([0-9A-F]{6})(?:, alpha: ([\d.]+))?\)/g)];
    if (dyn.length !== colors.length) fail(`platforms: Swift has ${dyn.length} dynamic UIColor lines, expected ${colors.length}.`);
  }

  // ============================================================== Kotlin
  {
    const L = [];
    L.push(`// Atlas Design ${version} platform tokens: Android, Jetpack Compose.`);
    L.push('// Generated by node _core/build/build.mjs from _core/primitives.json, _core/semantics.json and _core/contrast-high.json. Do not edit by hand.');
    L.push('// Frameless data objects: copy into your app and use the semantic roles only.');
    L.push('package design.atlas.tokens');
    L.push('');
    L.push('import androidx.compose.ui.graphics.Color');
    L.push('import androidx.compose.ui.unit.dp');
    L.push('import androidx.compose.ui.unit.em');
    L.push('import androidx.compose.ui.unit.sp');
    L.push('');
    L.push('object AtlasColors {', '    object Light {');
    for (const c of colors) L.push(`        val ${c.name} = Color(0x${c.light.argb})`);
    L.push('    }', '    object Dark {');
    for (const c of colors) L.push(`        val ${c.name} = Color(0x${c.dark.argb})`);
    L.push('    }', '}', '');
    for (const g of groups) {
      L.push(`object Atlas${g.key} {`);
      for (const e of g.entries) {
        if (e.kind === 'px' || e.kind === 'sp') L.push(`    val ${e.name} = (${num(e.value)}f).${e.kind === 'sp' ? 'sp' : 'dp'}`);
        else if (e.kind === 'em') L.push(`    val ${e.name} = (${num(e.value)}f).em`);
        else if (e.kind === 'number') L.push(`    const val ${e.name} = ${num(e.value)}f`);
        else if (e.kind === 'int' || e.kind === 'ms') L.push(`    const val ${e.name} = ${num(e.value)}`);
        else if (e.kind === 'string') L.push(`    const val ${e.name} = "${e.value}"`);
        else if (e.kind === 'array') L.push(`    val ${e.name} = floatArrayOf(${e.value.map((x) => num(x) + 'f').join(', ')})`);
      }
      L.push('}', '');
    }
    L.push('// Elevation: Compose elevation in dp from the semantic elevation tokens (level 1 = 1 dp of shadow lift).');
    L.push(`// ${shadows.map((s) => s.name).join(', ')}: map to Modifier.shadow(elevation = level.dp) or Surface tonalElevation.`);
    L.push('');
    const text = L.join('\n');
    files['_external/platforms/kotlin/AtlasTokens.kt'] = text;
    const cm = [...text.matchAll(/val (\w+) = Color\(0x([0-9A-F]{8})\)/g)];
    if (cm.length !== colors.length * 2) fail(`platforms: Kotlin has ${cm.length} colour lines, expected ${colors.length * 2}.`);
    else colors.forEach((c, i) => {
      for (const [k, m] of [['light', cm[i]], ['dark', cm[i + colors.length]]]) {
        const h = c[k];
        const a = parseInt(m[2].slice(0, 2), 16) / 255;
        if (m[1] !== c.name || m[2].slice(2) !== h.rrggbb || Math.abs(a - h.alpha) > 0.002) fail(`platforms: Kotlin colour ${c.name} ${k} is ${m[2]}, expected ${h.argb}.`);
      }
    });
    const un = [...text.matchAll(/val (\w+) = \((-?[\d.]+)f\)\.(dp|sp|em)/g)];
    const unGot = new Map(un.map((m) => [m[1], { v: parseFloat(m[2]), u: m[3] }]));
    const fl = [...text.matchAll(/const val (\w+) = (-?[\d.]+)f$/gm)].map((m) => ({ name: m[1], v: parseFloat(m[2]) }));
    const inum = [...text.matchAll(/const val (\w+) = (-?[\d.]+)$/gm)].filter((m) => !/f$/.test(m[0])).map((m) => ({ name: m[1], v: parseFloat(m[2]) }));
    const strs = [...text.matchAll(/const val (\w+) = "([^"]*)"$/gm)];
    const arr = [...text.matchAll(/val (\w+) = floatArrayOf\(([^)]*)\)/g)];
    let counts = { dp: 0, em: 0, f: 0, n: 0, s: 0, a: 0 };
    for (const g of groups) for (const e of g.entries) {
      if (e.kind === 'px' || e.kind === 'sp' || e.kind === 'em') {
        counts[e.kind] = (counts[e.kind] || 0) + 1;
        const unit = e.kind === 'px' ? 'dp' : e.kind;
        const got = unGot.get(e.name);
        if (!got) fail(`platforms: Kotlin is missing ${e.name}.`);
        else if (got.u !== unit || Math.abs(got.v - e.value) > 0.0001) fail(`platforms: Kotlin ${e.name} is ${got.v}.${got.u}, expected ${e.value} ${unit}.`);
      } else if (e.kind === 'number') {
        counts.f += 1;
        const got = fl.find((x) => x.name === e.name);
        if (!got || Math.abs(got.v - e.value) > 0.0001) fail(`platforms: Kotlin ${e.name} does not match ${e.value}.`);
      } else if (e.kind === 'int' || e.kind === 'ms') {
        counts.n += 1;
        const got = inum.find((x) => x.name === e.name);
        if (!got || Math.abs(got.v - e.value) > 0.0001) fail(`platforms: Kotlin ${e.name} does not match ${e.value}.`);
      } else if (e.kind === 'string') {
        counts.s += 1;
        const got = strs.find((x) => x[1] === e.name);
        if (!got || got[2] !== e.value) fail(`platforms: Kotlin string ${e.name} does not match.`);
      } else if (e.kind === 'array') {
        counts.a += 1;
        const got = arr.find((x) => x[1] === e.name);
        if (!got) fail(`platforms: Kotlin is missing ${e.name}.`);
      }
    }
    if (un.length !== counts.px + counts.sp + counts.em) fail(`platforms: Kotlin has ${un.length} dimension lines, expected ${counts.px + counts.sp + counts.em}.`);
    if (fl.length !== counts.f) fail(`platforms: Kotlin has ${fl.length} float constants, expected ${counts.f}.`);
    if (inum.length !== counts.n) fail(`platforms: Kotlin has ${inum.length} number constants, expected ${counts.n}.`);
    if (strs.length !== counts.s) fail(`platforms: Kotlin has ${strs.length} string constants, expected ${counts.s}.`);
    if (arr.length !== counts.a) fail(`platforms: Kotlin has ${arr.length} easing arrays, expected ${counts.a}.`);
  }

  // ============================================================== Dart (Flutter)
  {
    const L = [];
    L.push(`// Atlas Design ${version} platform tokens: Flutter (Dart).`);
    L.push('// Generated by node _core/build/build.mjs from _core/primitives.json, _core/semantics.json and _core/contrast-high.json. Do not edit by hand.');
    L.push('// Plain const classes: import this file and read AtlasColorsLight or AtlasColorsDark. Use semantic roles only.');
    L.push("import 'dart:ui' show Color;");
    L.push('');
    const cls = (cname, note) => { L.push(`class ${cname} {`, `  ${cname}._();`, `  // ${note}`); };
    cls('AtlasColorsLight', 'Light theme semantic colours.');
    for (const c of colors) L.push(`  static const Color ${c.name} = Color(0x${c.light.argb});`);
    L.push('}', '');
    cls('AtlasColorsDark', 'Dark theme semantic colours.');
    for (const c of colors) L.push(`  static const Color ${c.name} = Color(0x${c.dark.argb});`);
    L.push('}', '');
    for (const g of groups) {
      L.push(`class Atlas${g.key} {`, `  Atlas${g.key}._();`);
      for (const e of g.entries) {
        if (e.kind === 'int') L.push(`  static const int ${e.name} = ${num(e.value)};`);
        else if (e.kind === 'string') L.push(`  static const String ${e.name} = '${e.value}';`);
        else if (e.kind === 'array') L.push(`  static const List<double> ${e.name} = [${e.value.map((x) => num(x)).join(', ')}];`);
        else L.push(`  static const double ${e.name} = ${num(e.value)};`);
      }
      L.push('}', '');
    }
    L.push('// Elevation: use Material elevation or a BoxShadow built from the layer values in atlas-tokens.resolved.json.');
    L.push(`// ${shadows.map((s) => s.name).join(', ')}`);
    L.push('');
    const text = L.join('\n');
    files['_external/platforms/flutter/atlas_tokens.dart'] = text;
    const cm = [...text.matchAll(/static const Color (\w+) = Color\(0x([0-9A-F]{8})\);/g)];
    if (cm.length !== colors.length * 2) fail(`platforms: Dart has ${cm.length} colour lines, expected ${colors.length * 2}.`);
    else colors.forEach((c, i) => {
      for (const [k, m] of [['light', cm[i]], ['dark', cm[i + colors.length]]]) {
        const h = c[k];
        const a = parseInt(m[2].slice(0, 2), 16) / 255;
        if (m[1] !== c.name || m[2].slice(2) !== h.rrggbb || Math.abs(a - h.alpha) > 0.002) fail(`platforms: Dart colour ${c.name} ${k} is ${m[2]}, expected ${h.argb}.`);
      }
    });
    const db = [...text.matchAll(/static const double (\w+) = (-?[\d.]+);/g)].map((m) => ({ name: m[1], v: parseFloat(m[2]) }));
    const it = [...text.matchAll(/static const int (\w+) = (-?[\d.]+);/g)].map((m) => ({ name: m[1], v: parseFloat(m[2]) }));
    const st = [...text.matchAll(/static const String (\w+) = '([^']*)';/g)];
    const ar = [...text.matchAll(/static const List<double> (\w+) = \[([^\]]*)\];/g)];
    let counts = { d: 0, i: 0, s: 0, a: 0 };
    for (const g of groups) for (const e of g.entries) {
      if (e.kind === 'int') {
        counts.i += 1;
        const got = it.find((x) => x.name === e.name);
        if (!got || got.v !== e.value) fail(`platforms: Dart ${e.name} does not match ${e.value}.`);
      } else if (e.kind === 'string') {
        counts.s += 1;
        const got = st.find((x) => x[1] === e.name);
        if (!got || got[2] !== e.value) fail(`platforms: Dart string ${e.name} does not match.`);
      } else if (e.kind === 'array') {
        counts.a += 1;
        const got = ar.find((x) => x[1] === e.name);
        if (!got) fail(`platforms: Dart is missing ${e.name}.`);
      } else {
        counts.d += 1;
        const got = db.find((x) => x.name === e.name);
        if (!got || Math.abs(got.v - e.value) > 0.0001) fail(`platforms: Dart ${e.name} does not match ${e.value}.`);
      }
    }
    if (db.length !== counts.d) fail(`platforms: Dart has ${db.length} double constants, expected ${counts.d}.`);
    if (it.length !== counts.i) fail(`platforms: Dart has ${it.length} int constants, expected ${counts.i}.`);
    if (st.length !== counts.s) fail(`platforms: Dart has ${st.length} string constants, expected ${counts.s}.`);
    if (ar.length !== counts.a) fail(`platforms: Dart has ${ar.length} easing lists, expected ${counts.a}.`);
  }

  // ============================================================== TypeScript (React Native)
  {
    const L = [];
    L.push(`// Atlas Design ${version} platform tokens: React Native (TypeScript).`);
    L.push('// Generated by node _core/build/build.mjs from _core/primitives.json, _core/semantics.json and _core/contrast-high.json. Do not edit by hand.');
    L.push('// Numbers are density-independent pixels; durations are milliseconds.');
    L.push('');
    L.push('export const atlasColors = {', '  light: {');
    for (const c of colors) L.push(`    ${c.name}: '${c.lightCss}',`);
    L.push('  },', '  dark: {');
    for (const c of colors) L.push(`    ${c.name}: '${c.darkCss}',`);
    L.push('  },', '} as const;');
    L.push('');
    for (const g of groups) {
      L.push(`export const atlas${g.key} = {`);
      for (const e of g.entries) {
        if (e.kind === 'string') L.push(`  ${e.name}: '${e.value}',`);
        else if (e.kind === 'array') L.push(`  ${e.name}: [${e.value.map((x) => num(x)).join(', ')}],`);
        else L.push(`  ${e.name}: ${num(e.value)},`);
      }
      L.push('} as const;', '');
    }
    L.push('export type AtlasColorName = keyof typeof atlasColors.light;');
    L.push('');
    const text = L.join('\n');
    files['_external/platforms/react-native/atlas-tokens.ts'] = text;
    const block = (k) => { const m = text.match(new RegExp(`export const atlas${k} = \\{\\n([\\s\\S]*?)\\n\\} as const;`)); return m ? m[1] : ''; };
    const cb = text.match(/export const atlasColors = \{\n([\s\S]*?)\n\} as const;/);
    if (!cb) fail('platforms: TypeScript atlasColors block is missing.');
    else {
      const [lb, db2] = cb[1].split(/\n  dark: \{\n/);
      const lp = [...lb.matchAll(/(\w+): '(#[0-9a-f]{6}(?:[0-9a-f]{2})?)',/g)];
      const dp = [...(db2 || '').matchAll(/(\w+): '(#[0-9a-f]{6}(?:[0-9a-f]{2})?)',/g)];
      if (lp.length !== colors.length || dp.length !== colors.length) fail(`platforms: TypeScript has ${lp.length} light and ${dp.length} dark colours, expected ${colors.length} each.`);
      else colors.forEach((c, i) => {
        if (lp[i][1] !== c.name || lp[i][2] !== c.lightCss) fail(`platforms: TypeScript colour ${c.name} light is ${lp[i][2]}, expected ${c.lightCss}.`);
        if (dp[i][1] !== c.name || dp[i][2] !== c.darkCss) fail(`platforms: TypeScript colour ${c.name} dark is ${dp[i][2]}, expected ${c.darkCss}.`);
      });
    }
    for (const g of groups) {
      const body = block(g.key);
      const lines = body.split('\n');
      const got = new Map();
      for (const ln of lines) {
        const m = ln.match(/^  (\w+): (?:'([^']*)'|\[([^\]]*)\]|(-?[\d.]+)),$/);
        if (m) got.set(m[1], m[2] !== undefined ? m[2] : m[3] !== undefined ? m[3].replace(/\s+/g, '') : m[4]);
      }
      if (got.size !== g.entries.length) fail(`platforms: TypeScript atlas${g.key} has ${got.size} entries, expected ${g.entries.length}.`);
      for (const e of g.entries) {
        const exp = expectScalar('ts', e);
        if (!got.has(e.name)) fail(`platforms: TypeScript atlas${g.key} is missing ${e.name}.`);
        else if (String(got.get(e.name)) !== exp) fail(`platforms: TypeScript ${e.name} is ${got.get(e.name)}, expected ${exp}.`);
      }
    }
  }

  // semantic typography roles composed from the platform dimension, family and weight scales
  const typographyRoles = {};
  {
    const ty = sem.filter((x) => x.id.startsWith('typography.'));
    const parts = new Map();
    for (const tk of ty) {
      const seg = tk.id.split('.');
      const prop = seg.pop();
      const role = seg.slice(1).join('.');
      if (!parts.has(role)) parts.set(role, {});
      parts.get(role)[prop] = resolve(tk, 'light');
    }
    for (const [role, v] of [...parts.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
      const pxOfDim = (x) => pxOf(x);
      typographyRoles[role] = {
        family: v.family, size: v.size, sizePx: pxOfDim(v.size), weight: Number(v.weight), leading: v.leading, leadingPx: pxOfDim(v.leading), tracking: v.tracking,
      };
    }
    if (Object.keys(typographyRoles).length < 20) fail(`platforms: typography roles in the resolved JSON are incomplete (${Object.keys(typographyRoles).length}).`);
  }
  // ============================================================== resolved JSON for any other surface
  const resolvedJson = {
    typography: typographyRoles,
    $pattern: 'atlas.platforms/1',
    version,
    source: 'Generated by node _core/build/build.mjs from _core/primitives.json, _core/semantics.json and _core/contrast-high.json. Do not edit.',
    colors: { light: cssLight, dark: cssDark, highLight, highDark },
    scales: {
      dimension: Object.fromEntries([...dims.map((d) => [d.name, d.px]), ...layout.map((l) => [l.name, l.px])]),
      density: Object.fromEntries(density.map((d) => [d.name, { comfortable: d.comfortable, compact: d.compact, spacious: d.spacious }])),
      trackingEm: Object.fromEntries(tracks.map((t) => [t.name, t.em])),
      number: Object.fromEntries(nums.map((n) => [n.name, n.value])),
      fontFamily: Object.fromEntries(families.map((f) => [f.name, f.primary])),
      fontWeight: Object.fromEntries(weights.map((w) => [w.name, w.value])),
      durationMs: Object.fromEntries(durations.map((d) => [d.name, { full: d.full, reduced: d.reduced }])),
      easing: Object.fromEntries(easings.map((e) => [e.name, e.values])),
      shadow: Object.fromEntries(shadows.map((s) => [s.name, { light: s.light, dark: s.dark }])),
    },
  };
  {
    const txt = JSON.stringify(resolvedJson, null, 1) + '\n';
    files['_external/platforms/atlas-tokens.resolved.json'] = txt;
    try {
      const back = JSON.parse(txt);
      if (back.$pattern !== 'atlas.platforms/1' || back.version !== version) fail('platforms: resolved JSON header is wrong.');
      if (Object.keys(back.colors.light).length !== colors.length) fail('platforms: resolved JSON colour count is wrong.');
      for (const c of colors) if (back.colors.light[c.name] !== c.lightCss || back.colors.dark[c.name] !== c.darkCss) fail(`platforms: resolved JSON colour ${c.name} drifted.`);
    } catch (e) { fail(`platforms: resolved JSON does not parse: ${e.message}`); }
  }

  // ============================================================== email (static CSS + tables)
  {
    const role = (id) => colors.find((c) => c.id === id);
    const cls = (id) => 'ae-' + id.replace(/^color\./, '').replace(/\./g, '-');
    const prop = (id) => { const b = id.replace(/^color\./, ''); if (b.startsWith('bg.') || /(^|\.)bg$/.test(b) || /\.bg-/.test(b)) return 'background-color'; if (b.startsWith('border.') || /(^|\.)border$/.test(b)) return 'border-color'; return 'color'; };
    const C = [];
    C.push(`/* Atlas Design ${version} email tokens. Static values only: no CSS custom properties, no var(), no rem and no calc(), so they survive every email client. Generated by node _core/build/build.mjs; do not edit. */`);
    for (const id of EMAIL_ROLES) {
      const c = role(id);
      if (!c) { fail(`platforms: email role ${id} is not a semantic colour token.`); continue; }
      C.push(`.${cls(id)} { ${prop(id)}: ${c.lightCss}; }`);
    }
    C.push('', '@media (prefers-color-scheme: dark) {');
    for (const id of EMAIL_ROLES) {
      const c = role(id);
      if (!c) continue;
      C.push(`  .${cls(id)} { ${prop(id)}: ${c.darkCss}; }`);
    }
    C.push('}', '');
    const css = C.join('\n');
    files['_external/platforms/email/atlas-email.css'] = css;
    if (/var\(|rem|calc\(/.test(css.replace(/\/\*[\s\S]*?\*\//g, ''))) fail('platforms: email CSS uses a custom property, rem or calc.');
    const cssClasses = [...css.matchAll(/^\s*\.(ae-[\w-]+) \{ ([\w-]+): (#[0-9a-f]{6}(?:[0-9a-f]{2})?); \}/gm)];
    if (cssClasses.length !== EMAIL_ROLES.length * 2) fail(`platforms: email CSS has ${cssClasses.length} class rules, expected ${EMAIL_ROLES.length * 2}.`);
  }

  // ============================================================== embedded / automotive
  const palette = {}, pairs = [];
  let emb;
  {
    for (const mode of ['day', 'night', 'highDay', 'highNight']) palette[mode] = {};
    for (const [id] of EMBEDDED_ROLES) {
      const c = colors.find((x) => x.id === id);
      if (!c) { fail(`platforms: embedded role ${id} is not a semantic colour token.`); continue; }
      palette.day[c.name] = valueOf(id, 'light', false);
      palette.night[c.name] = valueOf(id, 'dark', false);
      palette.highDay[c.name] = valueOf(id, 'light', true);
      palette.highNight[c.name] = valueOf(id, 'dark', true);
    }
    for (const [fg, bg, min, label] of EMBEDDED_PAIRS) {
      const f = colors.find((x) => x.id === fg), b = colors.find((x) => x.id === bg);
      if (!f || !b) { fail(`platforms: embedded contrast pair ${fg} on ${bg} names a token that is not a semantic colour.`); continue; }
      const row = { foreground: f.name, background: b.name, label, min };
      for (const mode of ['day', 'night', 'highDay', 'highNight']) {
        const fv = hexParts(palette[mode][f.name]), bv = hexParts(palette[mode][b.name]);
        const r = +ratio([fv.r, fv.g, fv.b], [bv.r, bv.g, bv.b]).toFixed(2);
        row[mode] = r;
        if (r < min) fail(`platforms: embedded ${label} in ${mode} is ${r}:1, below ${min}:1 (${fg} ${palette[mode][f.name]} on ${bg} ${palette[mode][b.name]}).`);
      }
      pairs.push(row);
    }
    emb = {
      $pattern: 'atlas.embedded/1',
      version,
      surfaces: ['embedded', 'automotive', 'in-vehicle infotainment', 'instrument cluster', 'head unit', 'kiosk'],
      source: 'Generated by node _core/build/build.mjs from _core/semantics.json and _core/contrast-high.json. Do not edit.',
      targets: { textContrast: 4.5, largeTextAndUiContrast: 3, highContrastText: 7, minTouchTargetDp: 48 },
      palette,
      roles: EMBEDDED_ROLES.map(([id, use]) => { const c = colors.find((x) => x.id === id); if (!c) return { token: id, name: id, use }; return { token: id, name: c.name, use }; }),
      contrast: pairs,
    };
    const txt = JSON.stringify(emb, null, 1) + '\n';
    files['_external/platforms/embedded/atlas-embedded-palette.json'] = txt;
    try {
      const back = JSON.parse(txt);
      if (back.$pattern !== 'atlas.embedded/1') fail('platforms: embedded palette header is wrong.');
      for (const mode of ['day', 'night', 'highDay', 'highNight']) if (Object.keys(back.palette[mode]).length !== EMBEDDED_ROLES.length) fail(`platforms: embedded palette ${mode} is incomplete.`);
      for (const r of back.contrast) for (const mode of ['day', 'night', 'highDay', 'highNight']) if (r[mode] < r.min) fail(`platforms: embedded contrast re-check failed for ${r.label} in ${mode}.`);
      for (const mode of ['day', 'night', 'highDay', 'highNight']) for (const [id] of EMBEDDED_ROLES) {
        const c = colors.find((x) => x.id === id); if (!c) continue;
        const n = c.name;
        if (!hexParts(back.palette[mode][n])) fail(`platforms: embedded palette ${mode}.${n} is not a hex colour.`);
      }
    } catch (e) { fail(`platforms: embedded palette does not parse: ${e.message}`); }
  }


  // ============================================================== conversational / voice
  {
    const v = JSON.parse(JSON.stringify(VOICE));
    v.version = version;
    v.source = 'Generated by node _core/build/build.mjs. Status colours are read from _core/semantics.json; edit the rules here in _core/build/platforms.mjs and rebuild.';
    const st = {};
    for (const [k, row] of Object.entries(v.status)) {
      const c = colors.find((x) => x.id === row.colourToken);
      if (!c) { fail(`platforms: voice status ${k} uses ${row.colourToken}, which is not a semantic colour token.`); continue; }
      st[k] = { ...row, light: c.lightCss, dark: c.darkCss };
    }
    v.status = st;
    const txt = JSON.stringify(v, null, 1) + '\n';
    files['_external/platforms/voice/atlas-voice-tokens.json'] = txt;
    try {
      const back = JSON.parse(txt);
      if (back.$pattern !== 'atlas.voice/1' || back.version !== version) fail('platforms: voice header is wrong.');
      const need = ['role', 'tone', 'lengthDefault', 'lengthDetail', 'confirmRequired', 'confirmPrompt', 'confirmTimeout', 'errorUnknown', 'errorTimeout', 'errorNotAllowed', 'disclosureAi', 'interruption', 'repeat', 'handoff', 'numbers', 'statusPhrases'];
      for (const k of need) if (!back.promptTokens[k] || !String(back.promptTokens[k].value || '').trim() || !String(back.promptTokens[k].use || '').trim()) fail(`platforms: voice prompt token ${k} is missing or empty.`);
      for (const k of ['success', 'warning', 'danger', 'info']) {
        const s = back.status[k];
        const c = colors.find((x) => x.id === (s && s.colourToken));
        if (!c || s.light !== c.lightCss || s.dark !== c.darkCss) fail(`platforms: voice status ${k} colour does not match its token.`);
      }
      if (!(back.limits.defaultSentences > 0) || !(back.limits.confirmationWindowSeconds > 0)) fail('platforms: voice limits are missing.');
    } catch (e) { fail(`platforms: voice JSON does not parse: ${e.message}`); }
  }

  // ============================================================== manifest
  const counts = { colors: colors.length, dimensions: dims.length + layout.length, density: density.length, tracking: tracks.length, numbers: nums.length, fontFamilies: families.length, durations: durations.length, easings: easings.length, shadows: shadows.length };
  const manifest = {
    $pattern: 'atlas.platforms/1',
    version,
    generatedBy: 'node _core/build/build.mjs (_core/build/platforms.mjs)',
    sources: ['_core/primitives.json', '_core/semantics.json', '_core/component-tokens.json', '_core/contrast-high.json'],
    counts,
    platforms: [
      { id: 'web', name: 'Web (plain HTML)', status: 'shipped', files: ['_core/atlas.css', '_core/atlas.js', '_core/atlas.data.js', '_core/contracts/', '_core/build/validate.mjs'], note: 'The primary target: one stylesheet, one script, one data file. No other JS framework.' },
      { id: 'ios', name: 'iOS (SwiftUI, UIKit)', status: 'tokens exported', files: ['_external/platforms/swift/AtlasTokens.swift'], note: 'Semantic colours light and dark, dynamic UIColor, scales and density.' },
      { id: 'android', name: 'Android (Jetpack Compose)', status: 'tokens exported', files: ['_external/platforms/kotlin/AtlasTokens.kt'], note: 'Semantic colours light and dark, dp and sp scales, density.' },
      { id: 'flutter', name: 'Flutter', status: 'tokens exported', files: ['_external/platforms/flutter/atlas_tokens.dart'], note: 'Const colour, scale and motion classes.' },
      { id: 'react-native', name: 'React Native', status: 'tokens exported', files: ['_external/platforms/react-native/atlas-tokens.ts'], note: 'Typed colour, scale and motion objects.' },
      { id: 'macos', name: 'Desktop native: macOS (SwiftUI, AppKit)', status: 'tokens exported', files: ['_external/platforms/swift/AtlasTokens.swift'], note: 'Uses the Swift export.' },
      { id: 'windows', name: 'Desktop native: Windows (WinUI, WPF)', status: 'no dedicated export yet', files: ['_external/platforms/atlas-tokens.resolved.json'], note: 'Consumes the resolved JSON until a XAML export is added.' },
      { id: 'embedded', name: 'Embedded and automotive', status: 'palette exported', files: ['_external/platforms/embedded/atlas-embedded-palette.json'], note: 'Day, night and high-contrast palettes with measured contrast.' },
      { id: 'email', name: 'Email', status: 'static CSS exported', files: ['_external/platforms/email/atlas-email.css'], note: 'Literal hex values, no custom properties.' },
      { id: 'voice', name: 'Conversational and voice', status: 'semantic prompt tokens', files: ['_external/platforms/voice/atlas-voice-tokens.json'], note: 'Prompt rules, limits and status mapping for voice agents.' },
      { id: 'spatial', name: 'Spatial', status: 'not required', files: [], note: 'Owner decision, 18 December 2026: spatial is not in the platform matrix.' },
      { id: 'resolved', name: 'Any other surface', status: 'resolved JSON', files: ['_external/platforms/atlas-tokens.resolved.json'], note: 'Every token resolved flat in light, dark and high contrast, plus the resolved semantic typography roles.' },
      { id: 'pure-dtcg', name: 'Interop-safe DTCG tokens', status: 'pure DTCG', files: ['_external/tokens/atlas-tokens.dtcg.json'], note: 'Pure DTCG export: every Atlas calc expression pre-resolved to a standard DTCG value, no custom expression extension.' },
    ],
  };
  files['_external/platforms/MANIFEST.json'] = JSON.stringify(manifest, null, 1) + '\n';

  const pct = counts.colors;
  warnings.push(`platforms: Swift, Kotlin, Dart, React Native, email and resolved JSON carries ${pct} semantic colours, ${counts.dimensions} dimensions, ${counts.density} density tokens, ${counts.durations} durations, ${counts.easings} easings; embedded palette ${EMBEDDED_ROLES.length} roles; voice ${Object.keys(VOICE.promptTokens).length} prompt tokens`);
  return { files, manifest, counts, errors, warnings };
}
