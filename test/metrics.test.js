import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule } from '../src/lib/schedule.js';
import { summarizeSchedule } from '../src/lib/metrics.js';

describe('shift-hour metrics', () => {
  it('sums day and night hours into the total', () => {
    const summary = summarizeSchedule(buildSchedule({ patternId: 'pitman_223', startDate: '2026-01-01', days: 28 }));
    assert.equal(summary.dayHours, 96);
    assert.equal(summary.nightHours, 96);
    assert.equal(summary.totalScheduledHours, 192);
    assert.equal(summary.averageHoursPerWeek, 48);
  });

  it('keeps monthly buckets consistent with the grand total', () => {
    const summary = summarizeSchedule(buildSchedule({ patternId: 'dupont_12h', startDate: '2026-01-15', days: 90 }));
    const monthlyTotal = summary.monthly.reduce((sum, bucket) => sum + bucket.totalHours, 0);
    assert.equal(Math.round(monthlyTotal * 100) / 100, summary.totalScheduledHours);
    assert.ok(summary.monthly.length >= 3);
  });

  it('counts weekend work separately', () => {
    const schedule = buildSchedule({ patternId: 'seven_on_seven_off', startDate: '2026-01-01', days: 14 });
    const summary = summarizeSchedule(schedule);
    const manual = schedule.days
      .filter((day) => day.category !== 'off' && day.isWeekend)
      .reduce((sum, day) => sum + day.hours, 0);
    assert.equal(summary.weekendHours, manual);
    assert.equal(summary.weekendShifts, 2);
  });

  it('computes one rest interval between each pair of worked shifts', () => {
    const schedule = buildSchedule({ patternId: 'pitman_223', startDate: '2026-01-01', days: 7 });
    const summary = summarizeSchedule(schedule);
    assert.equal(summary.restIntervals.count, schedule.summary.dayShifts + schedule.summary.nightShifts - 1);
    assert.equal(summary.restIntervals.detail[0].restHours, 12);
  });

  it('finds the longest consecutive night streak', () => {
    const summary = summarizeSchedule(buildSchedule({ patternId: 'nurse_3x12', startDate: '2026-01-05', days: 14 }));
    assert.equal(summary.longestNightStreak, 3);
    assert.equal(summary.nightShiftShare, 50);
  });

  it('reports the shortest rest gap and flags no sub-eleven-hour gaps for standard patterns', () => {
    const summary = summarizeSchedule(buildSchedule({ patternId: 'continental_8h', startDate: '2026-02-02', days: 24 }));
    assert.ok(summary.restIntervals.count > 0);
    assert.equal(summary.restIntervals.underElevenHoursCount, 0);
    assert.ok(summary.restIntervals.minHours >= 11);
  });

  it('handles an all-off schedule without dividing by zero', () => {
    const summary = summarizeSchedule(buildSchedule({
      patternId: 'custom',
      customCycle: 'OOOO',
      startDate: '2026-04-01',
      days: 8,
    }));
    assert.equal(summary.shifts, 0);
    assert.equal(summary.totalScheduledHours, 0);
    assert.equal(summary.restIntervals.count, 0);
    assert.equal(summary.restIntervals.minHours, null);
    assert.equal(summary.nightShiftShare, 0);
  });

  it('keeps the longest work streak within the worked-day count', () => {
    const summary = summarizeSchedule(buildSchedule({ patternId: 'panama_223', startDate: '2026-01-05', days: 28 }));
    assert.equal(summary.longestWorkStreak, 3);
    assert.ok(summary.shifts > 0);
    assert.equal(summary.note.includes('No monetary'), true);
  });
});
