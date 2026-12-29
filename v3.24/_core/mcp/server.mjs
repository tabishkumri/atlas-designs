#!/usr/bin/env node
// ==========================================================================
// Atlas Design MCP server (Model Context Protocol, stdio transport).
// Zero dependencies. Run: node _core/mcp/server.mjs
// Messages are newline-delimited JSON-RPC 2.0 on stdin/stdout.
// The same tools, resources and prompts are also served over HTTP at
// /mcp on the site's Cloudflare Worker (_core/mcp/worker.mjs).
// ==========================================================================
import readline from 'node:readline';
import { createAtlasMcp } from './core.mjs';
import { createRpc } from './rpc.mjs';

const DEBUG = !!process.env.ATLAS_MCP_DEBUG;

let ctx;
try {
  ctx = await createAtlasMcp();
} catch (e) {
  process.stderr.write(`atlas-mcp: failed to load Atlas data: ${e && e.message ? e.message : e}\n`);
  process.exit(1);
}

const rpc = createRpc(ctx, { debug: (e) => { if (DEBUG) process.stderr.write(`atlas-mcp: ${e && e.stack ? e.stack : e}\n`); } });
const write = (obj) => { process.stdout.write(JSON.stringify(obj) + '\n'); };
const sendParseError = () => write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', async (line) => {
  const text = line.trim();
  if (!text) return;
  let msg;
  try { msg = JSON.parse(text); }
  catch { sendParseError(); return; }
  const messages = Array.isArray(msg) ? msg : [msg];
  for (const m of messages) {
    const res = await rpc.handle(m);
    if (res) write(res);
  }
});
rl.on('close', () => process.exit(0));
