#!/usr/bin/env node
// Proof that the build's lifecycle enforcement passes a clean token graph and fails every violation category.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkLifecycle } from '../build/lifecycle.mjs';

const dir = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'fixtures', 'lifecycle');
const cases = [
  ['good.json', null, null],
  ['bad-default.json', 'color.beta', 'default'],
  ['bad-dark.json', 'color.legacy', 'dark'],
  ['bad-compact.json', 'space.beta', 'compact'],
  ['bad-spacious.json', 'space.beta', 'spacious'],
  ['bad-reduced.json', 'motion.reduced', 'reduced'],
  ['bad-contrast-high.json', 'color.beta', 'contrast-high'],
  ['bad-brand.json', 'color.beta', 'brand'],
  ['bad-component.json', 'color.beta', 'component.button.bg'],
];
let failed = 0;
const line = (s) => console.log(`lifecycle-proof: ${s}`);
for (const [file, needle, context] of cases) {
  const data = JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8'));
  const errors = checkLifecycle({ tokens: data.tokens, componentTokens: data.componentTokens, highOverrides: data.highOverrides, brandOverrides: data.brandOverrides });
  if (!needle) {
    if (errors.length === 0) line(`good pass: ${file} -> 0 violations`);
    else { failed += 1; line(`good FAILED: ${file} -> ${errors.length} violations: ${errors[0]}`); }
  } else if (errors.length > 0 && errors.some((e) => e.includes(needle)) && errors.some((e) => e.includes(context))) {
    line(`bad fails as expected: ${file} -> ${errors.length} violation(s), e.g. ${errors[0]}`);
  } else {
    failed += 1;
    line(`bad FAILED: ${file} -> expected ${context} depending on ${needle}; got ${errors.length} error(s)${errors.length ? ': ' + errors[0] : ''}`);
  }
}
if (failed) { console.error(`lifecycle-proof: ${failed} of ${cases.length} cases failed.`); process.exit(1); }
line(`all ${cases.length} cases passed (clean graph passes; default, dark, compact, spacious, reduced, contrast-high, brand and component-chain violations each fail)`);
