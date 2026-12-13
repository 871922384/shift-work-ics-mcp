import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildSchedule, shiftWindow } from '../src/lib/schedule.js';

describe('schedule generation', () => {
  it('computes a 28-day Pitman cycle with exact counts', () => {
    const schedule = buildSchedule({ patternId: 'pitman_223', startDate: '2026-01-01', days: 28 });
    assert.equal(schedule.days.length, 28);
    assert.equal(schedule.summary.dayShifts, 8);
    assert.equal(schedule.summary.nightShifts, 8);
    assert.equal(schedule.summary.offDays, 12);
    assert.equal(schedule.summary.totalScheduledHours, 192);
    assert.equal(schedule.range.endDate, '2026-01-28');
  });

  it('accepts an inclusive endDate', () => {
    const schedule = buildSchedule({ patternId: 'nurse_3x12', startDate: '2026-03-01', endDate: '2026-03-10' });
    assert.equal(schedule.range.days, 10);
    assert.equal(schedule.days.at(-1).date, '2026-03-10');
  });

  it('anchors day one to the first cycle code', () => {
    const schedule = buildSchedule({ patternId: 'pitman_223', startDate: '2026-01-02', days: 2 });
    assert.deepEqual(schedule.days.map((day) => day.code), ['D', 'D']);
    assert.equal(schedule.days[0].cycleDay, 1);
    assert.equal(schedule.days[1].cycleDay, 2);
  });

  it('ends a night shift on the following calendar day', () => {
    const schedule = buildSchedule({ patternId: 'custom', customCycle: 'N', startDate: '2026-01-03', days: 1 });
    const day = schedule.days[0];
    assert.equal(day.code, 'N');
    assert.equal(day.startTime, '19:00');
    assert.equal(day.endTime, '07:00');
    assert.equal(day.endDate, '2026-01-04');
    assert.equal(day.hours, 12);
  });

  it('exports a 24-hour duty that ends the next morning', () => {
    const schedule = buildSchedule({ patternId: 'firefighter_24_48', startDate: '2026-05-01', days: 1 });
    const day = schedule.days[0];
    assert.equal(day.startTime, '08:00');
    assert.equal(day.endTime, '08:00');
    assert.equal(day.endDate, '2026-05-02');
    assert.equal(day.hours, 24);
  });

  it('supports a custom cycle', () => {
    const schedule = buildSchedule({
      patternId: 'custom',
      customCycle: 'DNO',
      startDate: '2026-06-01',
      days: 6,
    });
    assert.deepEqual(schedule.days.map((day) => day.code), ['D', 'N', 'O', 'D', 'N', 'O']);
    assert.equal(schedule.pattern.cycleDays, 3);
  });

  it('exposes eight-hour early and late shifts', () => {
    const schedule = buildSchedule({ patternId: 'continental_8h', startDate: '2026-02-02', days: 8 });
    assert.deepEqual(schedule.days.map((day) => day.startTime), [
      '06:00', '06:00', '14:00', '14:00', '22:00', '22:00', null, null,
    ]);
    assert.equal(schedule.summary.totalScheduledHours, 48);
  });

  it('counts only worked days as weekend shifts', () => {
    const schedule = buildSchedule({ patternId: 'two_on_two_off_12h', startDate: '2026-01-01', days: 28 });
    const manual = schedule.days.filter((day) => day.isWeekend && day.category !== 'off').length;
    assert.equal(schedule.summary.weekendShifts, manual);
    assert.ok(schedule.summary.weekendShifts < schedule.summary.dayShifts + schedule.summary.nightShifts);
  });

  it('rejects ambiguous or missing ranges', () => {
    assert.throws(
      () => buildSchedule({ patternId: 'pitman_223', startDate: '2026-01-01', days: 7, endDate: '2026-01-07' }),
      /either days or endDate/,
    );
    assert.throws(
      () => buildSchedule({ patternId: 'pitman_223', startDate: '2026-01-01' }),
      /Provide days/,
    );
  });

  it('rejects invalid dates and oversized ranges', () => {
    assert.throws(
      () => buildSchedule({ patternId: 'pitman_223', startDate: '2026-02-30', days: 7 }),
      /Invalid calendar date/,
    );
    assert.throws(
      () => buildSchedule({ patternId: 'pitman_223', startDate: '2026-01-01', days: 367 }),
      /between 1 and 366/,
    );
    assert.throws(
      () => buildSchedule({ patternId: 'pitman_223', startDate: '2026-01-01', endDate: '2025-12-31' }),
      /on or after/,
    );
  });

  it('computes shift windows directly', () => {
    const window = shiftWindow('2026-01-03', { start: '19:00', hours: 12, category: 'night', label: 'Night' });
    assert.equal(window.crossesMidnight, true);
    assert.equal(window.endDate, '2026-01-04');
    assert.equal(window.endTime, '07:00');
    const off = shiftWindow('2026-01-03', { start: null, hours: 0, category: 'off', label: 'Off' });
    assert.equal(off.startMs, null);
  });
});
