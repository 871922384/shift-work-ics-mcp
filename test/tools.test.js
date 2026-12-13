import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { toolMap, tools } from '../src/tools/index.js';

function handler(name) {
  return toolMap.get(name).handler;
}

describe('tool handlers', () => {
  it('registers all ten tools with handlers', () => {
    assert.equal(tools.length, 10);
    for (const tool of tools) {
      assert.equal(typeof tool.handler, 'function');
    }
  });

  it('lists patterns through the tool layer', async () => {
    const output = await handler('list_shift_patterns')({});
    assert.equal(output.count, 13);
    assert.equal(output.webLink, 'https://jipaiban.junshian.cn/');
  });

  it('generates a schedule through the tool layer', async () => {
    const output = await handler('generate_shift_schedule')({
      pattern: 'nurse_3x12',
      startDate: '2026-03-01',
      days: 14,
    });
    assert.equal(output.days.length, 14);
    assert.equal(output.summary.nightShifts, 3);
    assert.match(output.disclaimer, /no monetary calculations/i);
  });

  it('exports ICS through the tool layer', async () => {
    const output = await handler('export_shift_ics')({
      pattern: 'two_on_two_off_12h',
      startDate: '2026-01-01',
      days: 4,
    });
    assert.match(output.ics, /^BEGIN:VCALENDAR\r\n/);
    assert.equal(output.meta.eventCount, 2);
    assert.match(output.importHint, /\.ics/);
  });

  it('checks holiday collisions through the tool layer', async () => {
    const output = await handler('check_holiday_collisions')({
      countries: 'all',
      pattern: 'two_on_two_off_12h',
      startDate: '2026-12-24',
      days: 3,
    });
    assert.ok(output.holidayCount > 10);
    assert.ok(output.onDutyCount > 0);
    assert.ok(output.offCount > 0);
    assert.match(output.disclaimer, /verify/i);
  });

  it('summarizes hours through the tool layer', async () => {
    const output = await handler('summarize_shift_hours')({
      pattern: 'pitman_223',
      startDate: '2026-01-01',
      days: 28,
    });
    assert.equal(output.totalScheduledHours, 192);
    assert.equal(output.monthly.length, 1);
    assert.equal(output.restIntervals.count, 15);
  });

  it('plans sleep through the tool layer', async () => {
    const output = await handler('plan_night_shift_sleep')({ startDate: '2026-01-05', nights: 2 });
    assert.equal(output.nightCount, 2);
    assert.match(output.disclaimer, /Not medical advice/);
  });

  it('solves leave through the tool layer', async () => {
    const output = await handler('solve_fair_annual_leave_lottery')({
      staff: [{ id: 'S1', preferences: ['P1'] }],
      periods: [{ id: 'P1', capacity: 1 }],
    });
    assert.equal(output.assignments.length, 1);
    assert.equal(output.proof.deadlockFree, true);
  });

  it('runs a duty draw through the tool layer', async () => {
    const output = await handler('run_verifiable_fair_duty_draw')({
      seed: 'tool-seed',
      participants: ['A1', 'B2', 'C3'],
      slots: ['New Year'],
    });
    assert.equal(output.assignments.length, 1);
    assert.match(output.auditHash, /^sha256:[0-9a-f]{64}$/);
  });

  it('builds a swap summary through the tool layer', async () => {
    const output = await handler('build_shift_swap_summary')({
      requester: { id: 'S-01', date: '2026-12-24', label: 'Day', hours: 12 },
      partner: { id: 'S-02', date: '2026-12-25', label: 'Night', hours: 12 },
    });
    assert.equal(output.balance.balanced, true);
    assert.match(output.markdown, /Shift swap request/);
    assert.match(output.text, /Requester S-01/);
  });

  it('returns web tool links through the tool layer', async () => {
    const output = await handler('get_jipaiban_web_tools')({});
    assert.equal(output.tools.length, 6);
    assert.equal(output.accountRequired, false);
  });

  it('rejects missing required arguments on every argument-taking tool', async () => {
    const names = [
      'generate_shift_schedule',
      'export_shift_ics',
      'check_holiday_collisions',
      'summarize_shift_hours',
      'plan_night_shift_sleep',
      'solve_fair_annual_leave_lottery',
      'run_verifiable_fair_duty_draw',
      'build_shift_swap_summary',
    ];
    for (const name of names) {
      await assert.rejects(handler(name)({}), undefined, name);
    }
  });
});
