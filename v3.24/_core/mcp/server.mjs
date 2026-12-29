#!/usr/bin/env node
// ==========================================================================
// Atlas Design MCP server (Model Context Protocol, stdio transport).
// Zero dependencies. Run: node _core/mcp/server.mjs
// Messages are newline-delimited JSON-RPC 2.0 on stdin/stdout.
// ==========================================================================
import readline from 'node:readline';
import { createAtlasMcp, McpToolError, MCP_TOOLS } from './core.mjs';

const SUPPORTED_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];
const DEBUG = !!process.env.ATLAS_MCP_DEBUG;

let ctx;
try {
  ctx = await createAtlasMcp();
} catch (e) {
  process.stderr.write(`atlas-mcp: failed to load Atlas data: ${e && e.message ? e.message : e}\n`);
  process.exit(1);
}

const write = (obj) => { process.stdout.write(JSON.stringify(obj) + '\n'); };
const sendResult = (id, result) => write({ jsonrpc: '2.0', id, result });
const sendError = (id, code, message, data) => write({ jsonrpc: '2.0', id, error: { code, message, ...(data === undefined ? {} : { data }) } });
const isNotification = (msg) => msg.id === undefined;

const INSTRUCTIONS = 'Atlas Design is a general, industry-agnostic design system. Use atlas_info first, then atlas_search or atlas_list_components, read each component in full with atlas_get_component, read the rules with atlas_get_rules, look up values with atlas_list_tokens or atlas_get_token, and validate finished HTML with atlas_validate_html. Write only Atlas classes, data-* attributes and semantic tokens.';

async function handle(msg) {
  if (!msg || typeof msg !== 'object' || Array.isArray(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
    sendError(msg && typeof msg === 'object' && msg.id !== undefined ? msg.id : null, -32600, 'Invalid Request');
    return;
  }
  const { id, method, params } = msg;
  const notification = isNotification(msg);
  try {
    switch (method) {
      case 'initialize': {
        if (notification) return;
        const requested = params && params.protocolVersion;
        const protocolVersion = SUPPORTED_PROTOCOLS.includes(requested) ? requested : SUPPORTED_PROTOCOLS[0];
        sendResult(id, {
          protocolVersion,
          capabilities: { tools: { listChanged: false }, resources: { listChanged: false, subscribe: false }, prompts: { listChanged: false } },
          serverInfo: { name: 'atlas-design', title: 'Atlas Design', version: ctx.version },
          instructions: INSTRUCTIONS,
        });
        return;
      }
      case 'notifications/initialized':
      case 'notifications/cancelled':
        return;
      case 'ping':
        if (!notification) sendResult(id, {});
        return;
      case 'tools/list':
        if (!notification) sendResult(id, { tools: MCP_TOOLS });
        return;
      case 'tools/call': {
        const name = params && params.name;
        const args = (params && params.arguments) || {};
        if (!MCP_TOOLS.some((t) => t.name === name)) { sendError(id, -32602, `Unknown tool: ${name}`); return; }
        try {
          const result = await ctx.callTool(name, args);
          sendResult(id, { content: [{ type: 'text', text: JSON.stringify(result, null, 1) }] });
        } catch (e) {
          if (e instanceof McpToolError) sendResult(id, { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }], isError: true });
          else throw e;
        }
        return;
      }
      case 'resources/list':
        if (!notification) sendResult(id, ctx.resourcesList());
        return;
      case 'resources/read': {
        try { sendResult(id, ctx.resourceRead(params && params.uri)); }
        catch (e) { if (e instanceof McpToolError) sendError(id, -32002, e.message); else throw e; }
        return;
      }
      case 'prompts/list':
        if (!notification) sendResult(id, ctx.promptsList());
        return;
      case 'prompts/get': {
        try { sendResult(id, ctx.promptsGet(params || {})); }
        catch (e) { if (e instanceof McpToolError) sendError(id, -32602, e.message); else throw e; }
        return;
      }
      default:
        if (!notification) sendError(id, -32601, `Method not found: ${method}`);
        return;
    }
  } catch (e) {
    if (DEBUG) process.stderr.write(`atlas-mcp: ${e && e.stack ? e.stack : e}\n`);
    if (!notification) sendError(id, -32603, 'Internal error', String(e && e.message || e));
  }
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', (line) => {
  const text = line.trim();
  if (!text) return;
  let msg;
  try { msg = JSON.parse(text); }
  catch { sendError(null, -32700, 'Parse error'); return; }
  if (Array.isArray(msg)) { for (const m of msg) handle(m); return; }
  handle(msg);
});
rl.on('close', () => process.exit(0));
