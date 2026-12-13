import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  addDaysISO,
  dateTimeMs,
  diffDaysISO,
  eachISO,
  formatHours,
  hhmmToMinutes,
  isWeekendISO,
  minutesToHHMM,
  msToDateAndTime,
  parseISODate,
  utcToISO,
  weekdayName,
} from '../src/lib/dates.js';

describe('date helpers', () => {
  it('parses a valid ISO date', () => {
    assert.deepEqual(parseISODate('2026-02-17'), {
      year: 2026,
      month: 2,
      day: 17,
      iso: '2026-02-17',
      ms: Date.UTC(2026, 1, 17),
    });
  });

  it('rejects malformed and impossible dates', () => {
    assert.throws(() => parseISODate('2026-2-1'), /ISO date/);
    assert.throws(() => parseISODate('2023-02-29'), /Invalid calendar date/);
    assert.throws(() => parseISODate('2026-13-01'), /Invalid calendar date/);
    assert.throws(() => parseISODate(20260101), /ISO date/);
  });

  it('accepts a real leap day', () => {
    assert.equal(parseISODate('2024-02-29').day, 29);
  });

  it('adds days across month and year boundaries', () => {
    assert.equal(addDaysISO('2026-12-31', 1), '2027-01-01');
    assert.equal(addDaysISO('2026-03-01', -1), '2026-02-28');
    assert.equal(addDaysISO('2024-02-28', 1), '2024-02-29');
  });

  it('computes the difference in calendar days', () => {
    assert.equal(diffDaysISO('2026-01-01', '2026-01-31'), 30);
    assert.equal(diffDaysISO('2026-01-31', '2026-01-01'), -30);
    assert.equal(diffDaysISO('2026-01-01', '2026-01-01'), 0);
  });

  it('returns weekday names and weekend flags', () => {
    assert.equal(weekdayName('2026-01-01'), 'Thursday');
    assert.equal(weekdayName('2026-01-03'), 'Saturday');
    assert.equal(isWeekendISO('2026-01-04'), true);
    assert.equal(isWeekendISO('2026-01-05'), false);
  });

  it('validates and converts HH:MM values', () => {
    assert.equal(hhmmToMinutes('00:00'), 0);
    assert.equal(hhmmToMinutes('23:59'), 1439);
    assert.equal(minutesToHHMM(1439), '23:59');
    assert.equal(minutesToHHMM(1440), '00:00');
    assert.equal(minutesToHHMM(-30), '23:30');
    assert.throws(() => hhmmToMinutes('24:00'), /24-hour time/);
    assert.throws(() => hhmmToMinutes('7:00'), /24-hour time/);
  });

  it('generates an inclusive date list', () => {
    const dates = eachISO('2026-12-30', 3);
    assert.deepEqual(dates, ['2026-12-30', '2026-12-31', '2027-01-01']);
    assert.throws(() => eachISO('2026-01-01', 0), /positive integer/);
  });

  it('builds and splits date-time values', () => {
    const ms = dateTimeMs('2026-01-03', '19:00');
    assert.deepEqual(msToDateAndTime(ms), { date: '2026-01-03', time: '19:00' });
    const nextDay = msToDateAndTime(ms + 12 * 3_600_000);
    assert.deepEqual(nextDay, { date: '2026-01-04', time: '07:00' });
  });

  it('formats hours and converts UTC milliseconds back to a date', () => {
    assert.equal(formatHours(12.3456), 12.35);
    assert.equal(utcToISO(Date.UTC(2026, 11, 25)), '2026-12-25');
  });
});
