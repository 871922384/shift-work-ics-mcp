import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  PATTERN_IDS,
  describePattern,
  getPattern,
  listPatterns,
  parseCustomCycle,
} from '../src/lib/patterns.js';

describe('shift patterns', () => {
  it('exposes 13 patterns including custom', () => {
    const patterns = listPatterns();
    assert.equal(patterns.length, 13);
    assert.equal(new Set(patterns.map((pattern) => pattern.id)).size, 13);
    assert.ok(PATTERN_IDS.includes('custom'));
  });

  it('contains every required global pattern id', () => {
    const required = [
      'pitman_223',
      'dupont_12h',
      'panama_223',
      'nurse_3x12',
      'firefighter_24_48',
      'four_on_four_off',
      'continental_8h',
      'hospital_day_night_off',
      'four_shift_three_crew',
      'five_shift_three_crew',
    ];
    for (const id of required) assert.ok(PATTERN_IDS.includes(id), id);
  });

  it('keeps cycle length equal to cycleDays for every built-in pattern', () => {
    for (const pattern of listPatterns()) {
      if (pattern.id === 'custom') continue;
      assert.equal(pattern.cycle.length, pattern.cycleDays, pattern.id);
      assert.ok(pattern.cycleDays > 0);
    }
  });

  it('defines a shift type for every code in every cycle', () => {
    for (const pattern of listPatterns()) {
      for (const code of pattern.cycle) {
        assert.ok(pattern.shiftTypes[code], `${pattern.id} missing ${code}`);
      }
    }
  });

  it('computes internally consistent day/night/off statistics', () => {
    for (const pattern of listPatterns()) {
      if (pattern.id === 'custom') continue;
      assert.equal(
        pattern.dayShifts + pattern.nightShifts + pattern.offDays,
        pattern.cycleDays,
        pattern.id,
      );
      assert.ok(pattern.scheduledHoursPerCycle >= 0);
      assert.ok(pattern.averageHoursPerWeek > 0);
    }
  });

  it('marks eight-hour patterns with eight-hour shift types', () => {
    for (const id of ['continental_8h', 'four_shift_three_crew', 'five_shift_three_crew']) {
      const pattern = getPattern(id);
      assert.equal(pattern.shiftTypes.E.hours, 8);
      assert.equal(pattern.shiftTypes.N.hours, 8);
    }
  });

  it('marks the firefighter pattern as a 24-hour duty', () => {
    const pattern = getPattern('firefighter_24_48');
    assert.equal(pattern.shiftTypes.D.hours, 24);
    assert.equal(pattern.cycleDays, 3);
  });

  it('parses custom cycles with separators and lowercase codes', () => {
    assert.deepEqual(parseCustomCycle('dd nn / ooo'), ['D', 'D', 'N', 'N', 'O', 'O', 'O']);
    assert.deepEqual(parseCustomCycle('D,N,O'), ['D', 'N', 'O']);
  });

  it('expands a custom pattern with a computed cycle length', () => {
    const pattern = getPattern('custom', 'DNO');
    assert.equal(pattern.cycleDays, 3);
    assert.equal(pattern.cycle.join(''), 'DNO');
    assert.match(pattern.name, /Custom cycle/);
  });

  it('rejects unknown custom codes and missing custom cycles', () => {
    assert.throws(() => parseCustomCycle('DDX'), /Unknown shift code/);
    assert.throws(() => getPattern('custom'), /requires a customCycle/);
    assert.throws(() => getPattern('custom', ''), /customCycle/);
  });

  it('rejects unknown pattern ids with a helpful list', () => {
    assert.throws(() => getPattern('nope'), /Unknown pattern "nope"/);
    assert.throws(() => getPattern('nope'), /pitman_223/);
  });

  it('includes a web link on every listed pattern', () => {
    for (const pattern of listPatterns()) {
      assert.equal(pattern.webLink, 'https://jipaiban.junshian.cn/');
    }
  });

  it('returns defensive copies that cannot mutate the registry', () => {
    const first = getPattern('pitman_223');
    first.cycle[0] = 'O';
    const second = getPattern('pitman_223');
    assert.equal(second.cycle[0], 'D');
  });

  it('describes a pattern without exposing the full cycle', () => {
    const description = describePattern(getPattern('dupont_12h'));
    assert.equal(description.id, 'dupont_12h');
    assert.equal(description.cycleDays, 28);
    assert.equal(description.cycle, undefined);
  });
});
