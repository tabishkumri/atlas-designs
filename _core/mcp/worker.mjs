// ==========================================================================
// Atlas Design MCP server over HTTP (Model Context Protocol, Streamable HTTP).
// Cloudflare Worker entry (see wrangler.jsonc at the repo root):
//   POST /mcp  JSON-RPC 2.0 with the same tools, resources and prompts as
//              the local stdio server (_core/mcp/server.mjs). Stateless:
//              one JSON response per POST, no session, no GET event stream.
//   anything else is served from the site's static assets untouched.
// The core reads the same files the site serves (its assets binding), so the
// hosted endpoint always matches the deployed release and bundles no data.
// ==========================================================================
import { createAtlasMcp } from './core.mjs';
import { createRpc, SUPPORTED_PROTOCOLS } from './rpc.mjs';

const MCP_PATH = '/mcp';
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, MCP-Protocol-Version, Mcp-Session-Id',
  'Access-Control-Expose-Headers': 'MCP-Protocol-Version',
  'Access-Control-Max-Age': '86400',
};

// Repo-relative files the MCP core reads, loaded once per isolate from the static assets.
const ASSET_FILES = [
  '_core/atlas.data.js',
  '_core/mcp/manifest.json',
  '_core/atlas.css',
  '_core/atlas.js',
  '_core/primitives.json',
  '_core/semantics.json',
  '_core/feedback.json',
  '_core/component-tokens.json',
  'ai/llms.txt',
  'ai/llms-full.txt',
  '_core/contracts/index.json',
];

let rpcPromise = null;

async function assetText(env, rel) {
  const res = await env.ASSETS.fetch(new Request('https://assets.invalid/' + rel));
  if (!res.ok) throw new Error(`Atlas assets: ${rel} returned ${res.status}`);
  return res.text();
}

async function ready(env) {
  if (!rpcPromise) {
    rpcPromise = (async () => {
      const texts = await Promise.all(ASSET_FILES.map((rel) => assetText(env, rel)));
      const vfs = new Map();
      ASSET_FILES.forEach((rel, i) => vfs.set(rel, texts[i]));
      const index = JSON.parse(vfs.get('_core/contracts/index.json'));
      const names = [...new Set((index.contracts || []).map((c) => (c.file ? String(c.file).split('/').pop() : `${c.name}.json`)))];
      const contractTexts = await Promise.all(names.map((name) => assetText(env, '_core/contracts/' + name).catch(() => null)));
      names.forEach((name, i) => { if (contractTexts[i] != null) vfs.set('_core/contracts/' + name, contractTexts[i]); });
      const ctx = await createAtlasMcp(undefined, { vfs });
      return createRpc(ctx);
    })();
    rpcPromise.catch(() => { rpcPromise = null; });
  }
  return rpcPromise;
}

function jsonResponse(body, status = 200, extra = {}) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', ...CORS_HEADERS, ...extra } });
}

const rpcError = (code, message) => ({ jsonrpc: '2.0', id: null, error: { code, message } });

async function handleMcp(request, env) {
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS_HEADERS });
  if (request.method === 'GET') return jsonResponse(rpcError(-32000, 'This endpoint is stateless and offers no GET event stream; send JSON-RPC messages with POST /mcp.'), 405, { Allow: 'POST, OPTIONS' });
  if (request.method !== 'POST') return jsonResponse(rpcError(-32600, 'Method not allowed: POST JSON-RPC messages to /mcp.'), 405, { Allow: 'POST, OPTIONS' });
  const version = request.headers.get('MCP-Protocol-Version');
  if (version && !SUPPORTED_PROTOCOLS.includes(version)) return jsonResponse(rpcError(-32600, `Unsupported MCP-Protocol-Version "${version}". Supported: ${SUPPORTED_PROTOCOLS.join(', ')}.`), 400);
  let payload;
  try { payload = JSON.parse(await request.text()); }
  catch { return jsonResponse(rpcError(-32700, 'Parse error'), 400); }
  const batch = Array.isArray(payload);
  const messages = batch ? payload : [payload];
  const rpc = await ready(env);
  const responses = [];
  let invalid = false;
  for (const msg of messages) {
    const res = await rpc.handle(msg);
    if (!res) continue;
    if (res.error && res.error.code === -32600) invalid = true;
    responses.push(res);
  }
  if (!responses.length) return new Response(null, { status: 202, headers: CORS_HEADERS });
  return jsonResponse(batch ? responses : responses[0], invalid ? 400 : 200);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === MCP_PATH || url.pathname === MCP_PATH + '/') return handleMcp(request, env);
    return env.ASSETS.fetch(request);
  },
};
