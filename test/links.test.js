import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { getWebTools, WEB_TOOLS } from '../src/lib/links.js';

describe('JiPaiBan web tool links', () => {
  it('lists six browser tools', () => {
    const result = getWebTools();
    assert.equal(result.tools.length, 6);
    assert.equal(WEB_TOOLS.length, 6);
    assert.deepEqual(result.tools.map((tool) => tool.id), [
      'shift_cycle_generator',
      'printable_calendar',
      'night_shift_sleep_planner',
      'annual_leave_lottery',
      'fair_duty_draw',
      'annual_party_lucky_draw',
    ]);
  });

  it('provides English and Chinese tool hubs', () => {
    const result = getWebTools();
    assert.equal(result.site, 'https://jipaiban.junshian.cn/');
    assert.equal(result.locales.find((locale) => locale.locale === 'en').toolsHub, 'https://jipaiban.junshian.cn/en/tools/');
    assert.equal(result.locales.find((locale) => locale.locale === 'zh').toolsHub, 'https://jipaiban.junshian.cn/tools/');
  });

  it('gives every tool both locale links', () => {
    for (const tool of getWebTools().tools) {
      assert.equal(tool.links.en, 'https://jipaiban.junshian.cn/en/tools/');
      assert.equal(tool.links.zh, 'https://jipaiban.junshian.cn/tools/');
      assert.ok(tool.name.en.length > 0);
      assert.ok(tool.name.zh.length > 0);
    }
  });

  it('states that no account is required', () => {
    const result = getWebTools();
    assert.equal(result.accountRequired, false);
    assert.match(result.note, /no account/i);
  });
});
