// ==========================================================================
// Atlas Design MCP shared JSON-RPC layer (transport-neutral).
// _core/mcp/server.mjs (stdio) and _core/mcp/worker.mjs (Streamable HTTP on
// the Cloudflare Worker) both drive the same tools, resources, prompts and
// protocol negotiation through this file.
// ==========================================================================
import { McpToolError, MCP_TOOLS } from './core.mjs';

export const SUPPORTED_PROTOCOLS = ['2025-06-18', '2025-03-26', '2024-11-05'];
export const INSTRUCTIONS = 'Atlas Design is a general, industry-agnostic design system. Use atlas_info first, then atlas_search or atlas_list_components, read each component in full with atlas_get_component, read the rules with atlas_get_rules, look up values with atlas_list_tokens or atlas_get_token, and validate finished HTML with atlas_validate_html. Write only Atlas classes, data-* attributes and semantic tokens.';

const isNotification = (msg) => msg.id === undefined;

// Returns { handle(msg) }: one parsed JSON-RPC message in, its response object
// out, or null when the message is a notification and draws no reply.
export function createRpc(ctx, opts = {}) {
  const debug = opts.debug || (() => {});

  async function handle(msg) {
    if (!msg || typeof msg !== 'object' || Array.isArray(msg) || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') {
      return { jsonrpc: '2.0', id: msg && typeof msg === 'object' && msg.id !== undefined ? msg.id : null, error: { code: -32600, message: 'Invalid Request' } };
    }
    const { id, method, params } = msg;
    const notification = isNotification(msg);
    const result = (r) => (notification ? null : { jsonrpc: '2.0', id, result: r });
    const error = (code, message, data) => (notification ? null : { jsonrpc: '2.0', id, error: { code, message, ...(data === undefined ? {} : { data }) } });
    try {
      switch (method) {
        case 'initialize': {
          if (notification) return null;
          const requested = params && params.protocolVersion;
          const protocolVersion = SUPPORTED_PROTOCOLS.includes(requested) ? requested : SUPPORTED_PROTOCOLS[0];
          return result({
            protocolVersion,
            capabilities: { tools: { listChanged: false }, resources: { listChanged: false, subscribe: false }, prompts: { listChanged: false } },
            serverInfo: { name: 'atlas-design', title: 'Atlas Design', version: ctx.version },
            instructions: INSTRUCTIONS,
          });
        }
        case 'notifications/initialized':
        case 'notifications/cancelled':
          return null;
        case 'ping':
          return result({});
        case 'tools/list':
          return result({ tools: MCP_TOOLS });
        case 'tools/call': {
          const name = params && params.name;
          const args = (params && params.arguments) || {};
          if (!MCP_TOOLS.some((t) => t.name === name)) return error(-32602, `Unknown tool: ${name}`);
          try {
            const out = await ctx.callTool(name, args);
            return result({ content: [{ type: 'text', text: JSON.stringify(out, null, 1) }] });
          } catch (e) {
            if (e instanceof McpToolError) return result({ content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }], isError: true });
            throw e;
          }
        }
        case 'resources/list':
          return result(ctx.resourcesList());
        case 'resources/read': {
          try { return result(ctx.resourceRead(params && params.uri)); }
          catch (e) { if (e instanceof McpToolError) return error(-32002, e.message); throw e; }
        }
        case 'prompts/list':
          return result(ctx.promptsList());
        case 'prompts/get': {
          try { return result(ctx.promptsGet(params || {})); }
          catch (e) { if (e instanceof McpToolError) return error(-32602, e.message); throw e; }
        }
        default:
          return error(-32601, `Method not found: ${method}`);
      }
    } catch (e) {
      debug(e);
      return error(-32603, 'Internal error', String(e && e.message || e));
    }
  }

  return { handle };
}
