import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const BIN = join(ROOT, 'bin', 'shift-work-ics-mcp.js');

function runSession(inputs) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [BIN], { cwd: ROOT, stdio: ['pipe', 'pipe', 'pipe'] });
    let stdout = '';
    let stderr = '';
    const timer = setTimeout(() => {
      child.kill('SIGKILL');
      reject(new Error('stdio session timed out'));
    }, 15_000);
    child.stdout.setEncoding('utf8');
    child.stderr.setEncoding('utf8');
    child.stdout.on('data', (chunk) => { stdout += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    child.on('error', (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on('close', (code) => {
      clearTimeout(timer);
      resolve({ code, stdout, stderr });
    });
    for (const input of inputs) {
      child.stdin.write(`${typeof input === 'string' ? input : JSON.stringify(input)}\n`);
    }
    child.stdin.end();
  });
}

function parseLines(stdout) {
  return stdout
    .split('\n')
    .filter((line) => line.trim().length > 0)
    .map((line) => JSON.parse(line));
}

describe('stdio MCP end-to-end', () => {
  it('completes an initialize -> tools/list -> tools/call session', async () => {
    const { code, stdout, stderr } = await runSession([
      {
        jsonrpc: '2.0',
        id: 1,
        method: 'initialize',
        params: { protocolVersion: '2024-11-05', capabilities: {}, clientInfo: { name: 'e2e', version: '1' } },
      },
      { jsonrpc: '2.0', method: 'notifications/initialized' },
      { jsonrpc: '2.0', id: 2, method: 'tools/list' },
      {
        jsonrpc: '2.0',
        id: 3,
        method: 'tools/call',
        params: {
          name: 'export_shift_ics',
          arguments: { pattern: 'two_on_two_off_12h', startDate: '2026-01-01', days: 7 },
        },
      },
    ]);
    assert.equal(code, 0);
    assert.equal(stderr, '');
    const responses = parseLines(stdout);
    assert.equal(responses.length, 3);
    assert.equal(responses[0].result.serverInfo.name, 'shift-work-ics-mcp');
    assert.equal(responses[1].result.tools.length, 10);
    const icsPayload = JSON.parse(responses[2].result.content[0].text);
    assert.ok(icsPayload.ics.startsWith('BEGIN:VCALENDAR\r\n'));
    assert.equal(icsPayload.meta.eventCount, 4);
  });

  it('answers a JSON-RPC batch and skips notification members', async () => {
    const { stdout } = await runSession([
      [
        { jsonrpc: '2.0', id: 10, method: 'ping' },
        { jsonrpc: '2.0', method: 'notifications/initialized' },
        { jsonrpc: '2.0', id: 11, method: 'tools/list' },
      ],
    ]);
    const responses = parseLines(stdout);
    assert.equal(responses.length, 1);
    assert.equal(responses[0].length, 2);
    assert.equal(responses[0][0].result !== undefined, true);
    assert.equal(responses[0][1].result.tools.length, 10);
  });

  it('returns a parse error for malformed JSON without exiting', async () => {
    const { code, stdout } = await runSession([
      'this is not json',
      { jsonrpc: '2.0', id: 12, method: 'ping' },
    ]);
    assert.equal(code, 0);
    const responses = parseLines(stdout);
    assert.equal(responses.length, 2);
    assert.equal(responses[0].error.code, -32700);
    assert.equal(responses[0].id, null);
    assert.deepEqual(responses[1].result, {});
  });

  it('keeps stdout free of banners and log noise', async () => {
    const { stdout } = await runSession([
      { jsonrpc: '2.0', id: 20, method: 'initialize', params: {} },
      { jsonrpc: '2.0', id: 21, method: 'tools/call', params: { name: 'get_jipaiban_web_tools', arguments: {} } },
    ]);
    for (const line of stdout.split('\n').filter((entry) => entry.trim().length > 0)) {
      assert.doesNotThrow(() => JSON.parse(line));
      assert.equal(line.includes('shift-work-ics-mcp 1.0.0'), false);
    }
    const payload = JSON.parse(parseLines(stdout)[1].result.content[0].text);
    assert.equal(payload.tools.length, 6);
  });

  it('reports tool errors inside the JSON-RPC result envelope', async () => {
    const { code, stdout } = await runSession([
      {
        jsonrpc: '2.0',
        id: 30,
        method: 'tools/call',
        params: { name: 'plan_night_shift_sleep', arguments: { startDate: 'not-a-date' } },
      },
    ]);
    assert.equal(code, 0);
    const response = parseLines(stdout)[0];
    assert.equal(response.result.isError, true);
    assert.match(response.result.content[0].text, /ISO date/);
  });
});
