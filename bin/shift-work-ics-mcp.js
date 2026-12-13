#!/usr/bin/env node
import { createInterface } from 'node:readline';
import process from 'node:process';
import { handleMessage, SERVER_NAME } from '../src/server.js';
import { VERSION } from '../src/lib/constants.js';

const argv = process.argv.slice(2);

if (argv.includes('--version') || argv.includes('-v')) {
  process.stdout.write(`${SERVER_NAME} ${VERSION}\n`);
  process.exit(0);
}

if (argv.includes('--help') || argv.includes('-h')) {
  process.stdout.write(
    [
      `${SERVER_NAME} ${VERSION}`,
      '',
      'Usage: node bin/shift-work-ics-mcp.js',
      '',
      'Runs a zero-auth MCP JSON-RPC 2.0 server over stdio.',
      'Send newline-delimited JSON-RPC messages on stdin; responses are written to stdout.',
      'All tool output is local, offline, and template-only.',
      '',
    ].join('\n'),
  );
  process.exit(0);
}

process.stdout.on('error', () => {
  // The client disconnected; nothing useful remains to report.
});

function write(payload) {
  process.stdout.write(`${JSON.stringify(payload)}\n`);
}

async function processLine(line) {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error: invalid JSON.' } });
    return;
  }

  try {
    if (Array.isArray(message)) {
      if (message.length === 0) {
        write({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request: empty batch.' } });
        return;
      }
      const responses = [];
      for (const item of message) {
        const response = await handleMessage(item);
        if (response) responses.push(response);
      }
      if (responses.length > 0) write(responses);
      return;
    }
    const response = await handleMessage(message);
    if (response) write(response);
  } catch (error) {
    const id = message && Object.prototype.hasOwnProperty.call(message, 'id') ? message.id : null;
    write({ jsonrpc: '2.0', id, error: { code: -32603, message: 'Internal error.' } });
    process.stderr.write(`[${SERVER_NAME}] ${error && error.stack ? error.stack : String(error)}\n`);
  }
}

const rl = createInterface({ input: process.stdin, crlfDelay: Infinity, terminal: false });
let queue = Promise.resolve();

rl.on('line', (line) => {
  if (!line.trim()) return;
  queue = queue.then(() => processLine(line));
});

rl.on('close', () => {
  queue = queue.then(() => {
    process.exitCode = 0;
  });
});

process.on('SIGINT', () => {
  process.exitCode = 0;
  process.stdin.pause();
});
