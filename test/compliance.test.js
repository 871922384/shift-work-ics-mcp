import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import { tools } from '../src/tools/index.js';
import { VERSION } from '../src/lib/constants.js';

const ROOT = fileURLToPath(new URL('..', import.meta.url));

function walk(dir) {
  const files = [];
  for (const entry of readdirSync(dir)) {
    const full = join(dir, entry);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else if (entry.endsWith('.js')) files.push(full);
  }
  return files;
}

const sourceFiles = walk(join(ROOT, 'src')).concat([join(ROOT, 'bin', 'shift-work-ics-mcp.js')]);
const sourceText = sourceFiles.map((file) => readFileSync(file, 'utf8')).join('\n');
const readme = readFileSync(join(ROOT, 'README.md'), 'utf8');
const pkg = JSON.parse(readFileSync(join(ROOT, 'package.json'), 'utf8'));
const serverJson = JSON.parse(readFileSync(join(ROOT, 'server.json'), 'utf8'));
const glama = JSON.parse(readFileSync(join(ROOT, 'glama.json'), 'utf8'));
const mcpJson = JSON.parse(readFileSync(join(ROOT, '.mcp.json'), 'utf8'));
const smithery = readFileSync(join(ROOT, 'smithery.yaml'), 'utf8');
const citation = readFileSync(join(ROOT, 'CITATION.cff'), 'utf8');
const workflow = readFileSync(join(ROOT, '.github', 'workflows', 'ci.yml'), 'utf8');
const license = readFileSync(join(ROOT, 'LICENSE'), 'utf8');

describe('packaging and compliance', () => {
  it('declares zero runtime dependencies and no publish configuration', () => {
    assert.deepEqual(pkg.dependencies, {});
    assert.equal(pkg.publishConfig, undefined);
    assert.equal(pkg.type, 'module');
    assert.match(pkg.engines.node, />=20/);
  });

  it('ships all 10 tools with unique names and complete schemas', () => {
    assert.equal(tools.length, 10);
    assert.equal(new Set(tools.map((tool) => tool.name)).size, 10);
    for (const tool of tools) {
      assert.equal(tool.inputSchema.type, 'object');
      assert.equal(typeof tool.handler, 'function');
      assert.ok(tool.title.length > 3);
      assert.ok(tool.description.length > 80);
      assert.equal(tool.annotations.readOnlyHint, true);
      assert.equal(tool.annotations.destructiveHint, false);
    }
  });

  it('keeps monetary calculation vocabulary out of the implementation', () => {
    const forbidden = /\b(salary|payroll|wages?|overtime)\b/i;
    for (const file of sourceFiles) {
      const text = readFileSync(file, 'utf8');
      assert.equal(
        forbidden.test(text),
        false,
        `${relative(ROOT, file)} contains monetary calculation vocabulary`,
      );
    }
  });

  it('contains no network client or external runtime imports', () => {
    assert.equal(/\bfetch\s*\(/.test(sourceText), false);
    assert.equal(/node:https|node:http|https\.request|axios|XMLHttpRequest/.test(sourceText), false);
    const imported = [...sourceText.matchAll(/from\s+['"]([^'"]+)['"]/g)].map((match) => match[1]);
    for (const specifier of imported) {
      assert.ok(
        specifier.startsWith('.') || specifier.startsWith('node:'),
        `unexpected external import: ${specifier}`,
      );
    }
  });

  it('contains no clinical or personal-data field names', () => {
    assert.equal(/patient/i.test(sourceText), false);
    assert.equal(/diagnos/i.test(sourceText), false);
    assert.equal(/dateOfBirth|homeAddress|phoneNumber|medicalRecord/i.test(sourceText), false);
  });

  it('documents the required guardrails in the README', () => {
    for (const phrase of [
      'No payroll',
      'No salary',
      'No overtime',
      'Not medical advice',
      'not published to npm',
      'No remote push',
      'No automatic department',
      'No hospital',
      'synthetic',
      '/en/tools/',
      '简体中文',
    ]) {
      assert.ok(readme.includes(phrase), `README missing: ${phrase}`);
    }
  });

  it('ships consistent version metadata', () => {
    assert.equal(pkg.version, '1.0.0');
    assert.equal(VERSION, '1.0.0');
    assert.equal(serverJson.version, '1.0.0');
    assert.match(serverJson.name, /871922384/);
    assert.match(serverJson.repository.url, /github\.com\/871922384\/shift-work-ics-mcp/);
    assert.equal(JSON.stringify(serverJson).includes('"registryType":"npm"'), false);
    assert.match(citation, /version: 1\.0\.0/);
    assert.match(citation, /^cff-version: 1\.2\.0/m);
  });

  it('provides valid MCP client and registry metadata files', () => {
    assert.equal(mcpJson.mcpServers['shift-work-ics-mcp'].command, 'node');
    assert.deepEqual(mcpJson.mcpServers['shift-work-ics-mcp'].args, ['bin/shift-work-ics-mcp.js']);
    assert.match(smithery, /startCommand:/);
    assert.match(smithery, /type: stdio/);
    assert.match(smithery, /bin\/shift-work-ics-mcp\.js/);
    assert.deepEqual(glama.maintainers, ['871922384']);
  });

  it('runs CI on Node 20, 22, and 24', () => {
    assert.match(workflow, /node:\s*\[20,\s*22,\s*24\]/);
    assert.match(workflow, /npm test/);
    assert.match(workflow, /actions\/checkout@v4/);
    assert.match(workflow, /actions\/setup-node@v4/);
  });

  it('uses the MIT license', () => {
    assert.equal(pkg.license, 'MIT');
    assert.match(license, /^MIT License/);
    assert.match(license, /Copyright \(c\) 2026 871922384/);
  });

  it('keeps the README free of install-from-npm claims', () => {
    assert.equal(/npm (i|install|add) shift-work-ics-mcp/.test(readme), false);
    assert.equal(/npx shift-work-ics-mcp/.test(readme), false);
    assert.match(readme, /git clone https:\/\/github\.com\/871922384\/shift-work-ics-mcp\.git/);
  });

  it('links every public surface to the JiPaiBan site', () => {
    assert.ok(readme.includes('https://jipaiban.junshian.cn/'));
    assert.ok(readme.includes('https://jipaiban.junshian.cn/en/tools/'));
    assert.ok(readme.includes('https://jipaiban.junshian.cn/tools/'));
  });
});
