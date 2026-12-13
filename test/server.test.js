import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { handleMessage, SUPPORTED_PROTOCOL_VERSIONS } from '../src/server.js';
import { toolMap, tools } from '../src/tools/index.js';

function callTool(name, args, id = 99) {
  return handleMessage({
    jsonrpc: '2.0',
    id,
    method: 'tools/call',
    params: { name, arguments: args },
  });
}

describe('MCP JSON-RPC handler', () => {
  it('answers initialize with capabilities and server info', async () => {
    const response = await handleMessage({
      jsonrpc: '2.0',
      id: 1,
      method: 'initialize',
      params: { protocolVersion: '2025-06-18' },
    });
    assert.equal(response.id, 1);
    assert.equal(response.result.protocolVersion, '2025-06-18');
    assert.deepEqual(response.result.capabilities.tools, { listChanged: false });
    assert.equal(response.result.serverInfo.name, 'shift-work-ics-mcp');
    assert.equal(response.result.serverInfo.version, '1.0.0');
    assert.match(response.result.instructions, /10 tools/);
  });

  it('falls back to the first supported protocol version', async () => {
    const response = await handleMessage({
      jsonrpc: '2.0',
      id: 2,
      method: 'initialize',
      params: { protocolVersion: '2099-01-01' },
    });
    assert.equal(response.result.protocolVersion, SUPPORTED_PROTOCOL_VERSIONS[0]);
  });

  it('lists exactly 10 tools with schemas and annotations', async () => {
    const response = await handleMessage({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
    const listed = response.result.tools;
    assert.equal(listed.length, 10);
    assert.deepEqual(listed.map((tool) => tool.name), [
      'list_shift_patterns',
      'generate_shift_schedule',
      'export_shift_ics',
      'check_holiday_collisions',
      'summarize_shift_hours',
      'plan_night_shift_sleep',
      'solve_fair_annual_leave_lottery',
      'run_verifiable_fair_duty_draw',
      'build_shift_swap_summary',
      'get_jipaiban_web_tools',
    ]);
    for (const tool of listed) {
      assert.equal(tool.inputSchema.type, 'object');
      assert.equal(tool.annotations.readOnlyHint, true);
      assert.ok(tool.description.length > 80);
    }
    assert.equal(tools.length, 10);
    assert.equal(toolMap.size, 10);
  });

  it('calls list_shift_patterns and serializes the result as JSON text', async () => {
    const response = await callTool('list_shift_patterns', {});
    assert.equal(response.result.isError, false);
    const payload = JSON.parse(response.result.content[0].text);
    assert.equal(payload.count, 13);
    assert.equal(payload.patterns.length, 13);
  });

  it('calls generate_shift_schedule with valid arguments', async () => {
    const response = await callTool('generate_shift_schedule', {
      pattern: 'pitman_223',
      startDate: '2026-01-01',
      days: 7,
    });
    const payload = JSON.parse(response.result.content[0].text);
    assert.equal(payload.days.length, 7);
    assert.equal(payload.pattern.id, 'pitman_223');
    assert.match(payload.disclaimer, /Template-only/);
  });

  it('returns an isError result for an unknown tool', async () => {
    const response = await callTool('does_not_exist', {});
    assert.equal(response.result.isError, true);
    assert.match(response.result.content[0].text, /Unknown tool/);
  });

  it('returns an isError result for invalid tool arguments', async () => {
    const response = await callTool('generate_shift_schedule', {
      pattern: 'pitman_223',
      startDate: '2026-01-01',
      days: -5,
    });
    assert.equal(response.result.isError, true);
    assert.match(response.result.content[0].text, /between 1 and 366/);
  });

  it('ignores notifications and answers ping', async () => {
    assert.equal(
      await handleMessage({ jsonrpc: '2.0', method: 'notifications/initialized' }),
      null,
    );
    const pong = await handleMessage({ jsonrpc: '2.0', id: 7, method: 'ping' });
    assert.deepEqual(pong.result, {});
  });

  it('reports unknown methods and invalid requests', async () => {
    const unknown = await handleMessage({ jsonrpc: '2.0', id: 8, method: 'nope' });
    assert.equal(unknown.error.code, -32601);
    const invalid = await handleMessage({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: {} });
    assert.equal(invalid.error.code, -32602);
    assert.match(invalid.error.message, /tool name/);
    const badVersion = await handleMessage({ id: 10, method: 'ping' });
    assert.equal(badVersion.error.code, -32600);
  });
});
