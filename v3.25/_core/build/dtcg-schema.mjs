#!/usr/bin/env node
// Zero-dependency JSON Schema validator for the vendored official DTCG 2025.10 schema.
// Usage: node _core/build/dtcg-schema.mjs [--schema path] <tokens.json>
// Exit codes: 0 valid, 1 invalid, 2 usage/file error.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
export const SCHEMA_PATH = path.join(HERE, '..', 'schemas', 'dtcg-2025.10.json');
export const SCHEMA_SHA256 = '32e93b780e4e4bca778d0780cb797a560deedc470c608af16576223f7e42915f';
export function loadSchema(p = SCHEMA_PATH) { return JSON.parse(fs.readFileSync(p, 'utf8')); }

const typeOf = (x) => (x === null ? 'null' : Array.isArray(x) ? 'array' : typeof x === 'number' ? (Number.isInteger(x) ? 'integer' : 'number') : typeof x);
const typeMatches = (want, x) => { const t = typeOf(x); return want === 'number' ? (t === 'number' || t === 'integer') : t === want; };
const eq = (a, b) => JSON.stringify(a) === JSON.stringify(b);

function pointer(obj, ptr) {
  if (!ptr || ptr === '/') return obj;
  let cur = obj;
  for (const raw of ptr.replace(/^\//, '').split('/')) {
    const seg = raw.replace(/~1/g, '/').replace(/~0/g, '~');
    if (cur && typeof cur === 'object' && seg in cur) cur = cur[seg];
    else throw new Error(`unresolved pointer ${ptr}`);
  }
  return cur;
}

export function validateDTCG(data, schema = loadSchema()) {
  const errors = [];
  const root = schema;
  function resolveRef(ref, docRoot) {
    if (ref.startsWith('#')) {
      const target = pointer(docRoot, ref.slice(1));
      return { schema: target, docRoot: target && target.$id ? target : docRoot };
    }
    const [base, frag] = ref.split('#');
    if (base === root.$id) {
      const target = frag ? pointer(root, frag) : root;
      return { schema: target, docRoot: target && target.$id ? target : root };
    }
    if (root.definitions && root.definitions[base]) {
      const baseDef = root.definitions[base];
      const target = frag ? pointer(baseDef, frag) : baseDef;
      return { schema: target, docRoot: baseDef };
    }
    throw new Error(`unresolved $ref ${ref}`);
  }
  function check(sch, val, p, docRoot, errs) {
    if (sch === true || sch === undefined) return;
    if (sch === false) { errs.push(`${p}: not allowed`); return; }
    if (sch.$ref) {
      const r = resolveRef(sch.$ref, docRoot);
      check(r.schema, val, p, r.docRoot, errs);
      return;
    }
    if (sch.$id && sch !== root) docRoot = sch;
    if (sch.type !== undefined) {
      const types = Array.isArray(sch.type) ? sch.type : [sch.type];
      if (!types.some((t) => typeMatches(t, val))) { errs.push(`${p}: expected ${types.join('|')}, got ${typeOf(val)}`); return; }
    }
    if (sch.const !== undefined && !eq(val, sch.const)) errs.push(`${p}: must equal ${JSON.stringify(sch.const)}`);
    if (sch.enum && !sch.enum.some((e) => eq(val, e))) errs.push(`${p}: not one of ${sch.enum.length} allowed values`);
    if (typeof val === 'number' && Number.isFinite(val)) {
      if (sch.minimum !== undefined && val < sch.minimum) errs.push(`${p}: ${val} is below minimum ${sch.minimum}`);
      if (sch.maximum !== undefined && val > sch.maximum) errs.push(`${p}: ${val} is above maximum ${sch.maximum}`);
      if (sch.exclusiveMaximum !== undefined && val >= sch.exclusiveMaximum) errs.push(`${p}: ${val} is not below ${sch.exclusiveMaximum}`);
      if (sch.exclusiveMinimum !== undefined && val <= sch.exclusiveMinimum) errs.push(`${p}: ${val} is not above ${sch.exclusiveMinimum}`);
    }
    if (typeof val === 'string' && sch.pattern) {
      try { if (!new RegExp(sch.pattern).test(val)) errs.push(`${p}: does not match pattern ${sch.pattern}`); } catch { /* ignore bad pattern in schema */ }
    }
    if (Array.isArray(val)) {
      if (sch.minItems !== undefined && val.length < sch.minItems) errs.push(`${p}: needs at least ${sch.minItems} items`);
      if (sch.maxItems !== undefined && val.length > sch.maxItems) errs.push(`${p}: has more than ${sch.maxItems} items`);
      if (Array.isArray(sch.items)) {
        for (let i = 0; i < Math.min(val.length, sch.items.length); i += 1) check(sch.items[i], val[i], `${p}[${i}]`, docRoot, errs);
        if (val.length > sch.items.length) {
          if (sch.additionalItems === false) errs.push(`${p}: additional items not allowed`);
          else if (sch.additionalItems && typeof sch.additionalItems === 'object') for (let i = sch.items.length; i < val.length; i += 1) check(sch.additionalItems, val[i], `${p}[${i}]`, docRoot, errs);
        }
      } else if (sch.items && typeof sch.items === 'object') {
        val.forEach((x, i) => check(sch.items, x, `${p}[${i}]`, docRoot, errs));
      }
    }
    if (val && typeof val === 'object' && !Array.isArray(val)) {
      if (sch.required) for (const req of sch.required) if (!(req in val)) errs.push(`${p}: missing required property ${req}`);
      const matched = new Set();
      if (sch.properties) for (const [k, sub] of Object.entries(sch.properties)) if (k in val) { matched.add(k); check(sub, val[k], `${p}.${k}`, docRoot, errs); }
      if (sch.patternProperties) {
        for (const [pat, sub] of Object.entries(sch.patternProperties)) {
          const re = new RegExp(pat);
          for (const k of Object.keys(val)) if (re.test(k)) { matched.add(k); check(sub, val[k], `${p}.${k}`, docRoot, errs); }
        }
      }
      for (const k of Object.keys(val)) {
        if (matched.has(k)) continue;
        if (sch.additionalProperties === false) errs.push(`${p}: additional property ${k} not allowed`);
        else if (sch.additionalProperties && typeof sch.additionalProperties === 'object') check(sch.additionalProperties, val[k], `${p}.${k}`, docRoot, errs);
      }
    }
    if (sch.allOf) for (const s of sch.allOf) check(s, val, p, docRoot, errs);
    if (sch.anyOf) {
      let ok = false; const first = [];
      for (const s of sch.anyOf) { const e = []; check(s, val, p, docRoot, e); if (!e.length) ok = true; else if (!first.length) first.push(...e); }
      if (!ok) errs.push(`${p}: does not match any of anyOf (${first[0] || 'no match'})`);
    }
    if (sch.oneOf) {
      let matched = 0; const first = [];
      for (const s of sch.oneOf) { const e = []; check(s, val, p, docRoot, e); if (!e.length) matched += 1; else if (!first.length) first.push(...e); }
      if (matched !== 1) errs.push(`${p}: must match exactly one of oneOf (matched ${matched}${first.length ? `; e.g. ${first[0]}` : ''})`);
    }
    if (sch.not) { const e = []; check(sch.not, val, p, docRoot, e); if (!e.length) errs.push(`${p}: matches a not schema`); }
    if (sch.if) {
      const e = []; check(sch.if, val, p, docRoot, e);
      if (!e.length) { if (sch.then) check(sch.then, val, p, docRoot, errs); }
      else if (sch.else) check(sch.else, val, p, docRoot, errs);
    }
  }
  try { check(root, data, '$', root, errors); } catch (e) { errors.push(`validator: ${e.message}`); }
  return { valid: errors.length === 0, errors };
}

export function countTokens(node) {
  let n = 0;
  const walk = (x) => {
    if (!x || typeof x !== 'object') return;
    if ('$value' in x || '$ref' in x) { n += 1; return; }
    for (const [k, v] of Object.entries(x)) if (!k.startsWith('$')) walk(v);
  };
  walk(node);
  return n;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  let schemaPath = SCHEMA_PATH, file = null;
  for (let i = 0; i < args.length; i += 1) {
    if (args[i] === '--schema') schemaPath = args[++i];
    else if (!args[i].startsWith('--')) file = args[i];
  }
  if (!file) { console.error('usage: node _core/build/dtcg-schema.mjs [--schema path] <tokens.json>'); process.exit(2); }
  try {
    const schema = loadSchema(schemaPath);
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const res = validateDTCG(data, schema);
    if (res.valid) {
      console.log(`DTCG 2025.10 schema: valid (${countTokens(data)} tokens checked against ${path.basename(schemaPath)})`);
      process.exit(0);
    }
    console.error(`DTCG 2025.10 schema: ${res.errors.length} error(s) in ${file}`);
    for (const e of res.errors.slice(0, 60)) console.error(`  ${e}`);
    if (res.errors.length > 60) console.error(`  ... ${res.errors.length - 60} more`);
    process.exit(1);
  } catch (e) {
    console.error(`dtcg-schema: ${e.message}`);
    process.exit(2);
  }
}
