import { toolMap, tools, publicToolSchema } from './tools/index.js';
import { VERSION } from './lib/constants.js';

export const SERVER_NAME = 'shift-work-ics-mcp';
export const SERVER_TITLE = 'Shift-Work Schedule & Fair-Leave MCP';

export const SUPPORTED_PROTOCOL_VERSIONS = Object.freeze([
  '2024-11-05',
  '2025-03-26',
  '2025-06-18',
]);

const INSTRUCTIONS = [
  'Local, zero-auth shift-work assistant with 10 tools.',
  'Use list_shift_patterns first, then generate_shift_schedule, export_shift_ics, or summarize_shift_hours.',
  'All outputs are planning templates: a human manager must approve rosters and swaps.',
  'Sleep guidance is educational and is not medical advice.',
  'Use synthetic staff ids only; do not send names or personal records.',
].join(' ');

function result(id, payload) {
  return { jsonrpc: '2.0', id, result: payload };
}

function protocolError(id, code, message) {
  return { jsonrpc: '2.0', id, error: { code, message } };
}

function toolError(id, message) {
  return {
    jsonrpc: '2.0',
    id,
    result: {
      content: [{ type: 'text', text: `Error: ${message}` }],
      isError: true,
    },
  };
}

export async function handleMessage(message) {
  if (!message || typeof message !== 'object' || Array.isArray(message)) {
    return protocolError(null, -32600, 'Invalid Request: expected a JSON-RPC object.');
  }
  const hasId = Object.prototype.hasOwnProperty.call(message, 'id');
  const id = hasId ? message.id : null;

  if (message.jsonrpc !== '2.0') {
    return hasId ? protocolError(id, -32600, 'Invalid Request: jsonrpc must be "2.0".') : null;
  }
  const method = message.method;
  if (typeof method !== 'string' || method.length === 0) {
    return hasId ? protocolError(id, -32600, 'Invalid Request: missing method.') : null;
  }
  const params = message.params && typeof message.params === 'object' && !Array.isArray(message.params)
    ? message.params
    : {};

  if (!hasId) {
    return null;
  }

  switch (method) {
    case 'initialize': {
      const requested = params.protocolVersion;
      const negotiated = SUPPORTED_PROTOCOL_VERSIONS.includes(requested)
        ? requested
        : SUPPORTED_PROTOCOL_VERSIONS[0];
      return result(id, {
        protocolVersion: negotiated,
        capabilities: { tools: { listChanged: false } },
        serverInfo: {
          name: SERVER_NAME,
          title: SERVER_TITLE,
          version: VERSION,
        },
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping':
      return result(id, {});
    case 'tools/list':
      return result(id, { tools: tools.map(publicToolSchema) });
    case 'tools/call': {
      const name = params.name;
      if (typeof name !== 'string' || name.length === 0) {
        return protocolError(id, -32602, 'Invalid params: tools/call requires a tool name.');
      }
      const tool = toolMap.get(name);
      if (!tool) {
        return toolError(id, `Unknown tool "${name}". Available tools: ${tools.map((item) => item.name).join(', ')}.`);
      }
      const args = params.arguments === undefined ? {} : params.arguments;
      try {
        const output = await tool.handler(args);
        const text = typeof output === 'string' ? output : JSON.stringify(output, null, 2);
        return result(id, {
          content: [{ type: 'text', text }],
          isError: false,
        });
      } catch (error) {
        const messageText = error && typeof error.message === 'string' ? error.message : 'Tool execution failed.';
        return toolError(id, messageText);
      }
    }
    default:
      return protocolError(id, -32601, `Method not found: ${method}`);
  }
}

export { tools };
