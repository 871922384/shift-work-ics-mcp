import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { planNightShiftSleep } from '../src/lib/sleep.js';

describe('night-shift sleep planner', () => {
  it('builds one plan entry per night', () => {
    const plan = planNightShiftSleep({ startDate: '2026-01-05', nights: 3 });
    assert.equal(plan.nightCount, 3);
    assert.equal(plan.nights.length, 3);
    assert.equal(plan.nights[0].nightIndex, 1);
    assert.equal(plan.nights[2].nightIndex, 3);
  });

  it('places a four-hour anchor sleep after the commute home', () => {
    const plan = planNightShiftSleep({ startDate: '2026-01-05', nights: 1 });
    const night = plan.nights[0];
    assert.deepEqual(night.shift.end, { date: '2026-01-06', time: '07:00' });
    assert.deepEqual(night.anchorSleep.start, { date: '2026-01-06', time: '08:00' });
    assert.deepEqual(night.anchorSleep.end, { date: '2026-01-06', time: '12:00' });
    assert.equal(night.anchorSleep.hours, 4);
  });

  it('ends the pre-shift nap ninety minutes before the shift', () => {
    const plan = planNightShiftSleep({ startDate: '2026-01-05', nights: 1, napMinutes: 25 });
    const night = plan.nights[0];
    assert.deepEqual(night.preShiftNap.end, { date: '2026-01-05', time: '17:30' });
    assert.deepEqual(night.preShiftNap.start, { date: '2026-01-05', time: '17:05' });
    assert.equal(night.preShiftNap.durationMinutes, 25);
  });

  it('sets the caffeine cutoff eight hours before anchor sleep', () => {
    const plan = planNightShiftSleep({ startDate: '2026-01-05', nights: 1 });
    assert.equal(plan.nights[0].caffeineCutoff.date, '2026-01-06');
    assert.equal(plan.nights[0].caffeineCutoff.time, '00:00');
  });

  it('handles an eight-hour night starting at 22:00', () => {
    const plan = planNightShiftSleep({
      startDate: '2026-03-01',
      nights: 1,
      shiftStart: '22:00',
      shiftHours: 8,
    });
    const night = plan.nights[0];
    assert.deepEqual(night.shift.start, { date: '2026-03-01', time: '22:00' });
    assert.deepEqual(night.shift.end, { date: '2026-03-02', time: '06:00' });
    assert.equal(night.lightPlan.sunglassesOnCommuteHome, true);
  });

  it('includes an explicit non-medical disclaimer and educational guidance', () => {
    const plan = planNightShiftSleep({ startDate: '2026-01-05' });
    assert.match(plan.disclaimer, /Not medical advice/);
    assert.ok(plan.guidance.length >= 5);
    assert.equal(plan.anchorWindowTemplate.sleepHours, 4);
  });

  it('rejects out-of-range nights, shift hours, commute, and nap values', () => {
    assert.throws(() => planNightShiftSleep({ startDate: '2026-01-05', nights: 0 }), /between 1 and 14/);
    assert.throws(() => planNightShiftSleep({ startDate: '2026-01-05', shiftHours: 7 }), /between 8 and 24/);
    assert.throws(() => planNightShiftSleep({ startDate: '2026-01-05', commuteMinutes: 181 }), /between 0 and 180/);
    assert.throws(() => planNightShiftSleep({ startDate: '2026-01-05', napMinutes: 5 }), /between 10 and 45/);
  });
});
