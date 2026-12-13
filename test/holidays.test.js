import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  COUNTRY_CODES,
  checkHolidayCollisions,
  easterSunday,
  holidaysForYear,
  holidaysInRange,
  resolveCountries,
} from '../src/lib/holidays.js';
import { buildSchedule } from '../src/lib/schedule.js';

describe('public holiday data', () => {
  it('computes Easter Sunday for 2026 and 2027', () => {
    assert.equal(easterSunday(2026), '2026-04-05');
    assert.equal(easterSunday(2027), '2027-03-28');
  });

  it('places US Thanksgiving on the fourth Thursday', () => {
    const holidays = holidaysForYear('US', 2026);
    const thanksgiving = holidays.find((holiday) => holiday.name === 'Thanksgiving Day');
    assert.equal(thanksgiving.date, '2026-11-26');
  });

  it('includes UK Christmas and Boxing Day', () => {
    const dates = holidaysForYear('UK', 2026).map((holiday) => holiday.date);
    assert.ok(dates.includes('2026-12-25'));
    assert.ok(dates.includes('2026-12-26'));
  });

  it('places Canadian Victoria Day on the Monday before May 25', () => {
    const victoria = holidaysForYear('CA', 2026).find((holiday) => holiday.name === 'Victoria Day');
    assert.equal(victoria.date, '2026-05-18');
  });

  it('places Japanese Marine Day on the third Monday of July', () => {
    const marine = holidaysForYear('JP', 2026).find((holiday) => holiday.name === 'Marine Day');
    assert.equal(marine.date, '2026-07-20');
  });

  it('includes the Chinese Spring Festival statutory days for both years', () => {
    assert.ok(holidaysForYear('CN', 2026).some((holiday) => holiday.date === '2026-02-17'));
    assert.ok(holidaysForYear('CN', 2027).some((holiday) => holiday.date === '2027-02-06'));
  });

  it('returns a meaningful holiday list for every supported country and year', () => {
    for (const country of COUNTRY_CODES) {
      for (const year of [2026, 2027]) {
        const holidays = holidaysForYear(country, year);
        assert.ok(holidays.length >= 5, `${country} ${year}`);
        assert.equal(holidays[0].country, country);
        assert.ok(holidays.every((holiday) => holiday.date.startsWith(String(year))));
      }
    }
  });

  it('sorts holidays chronologically', () => {
    const holidays = holidaysForYear('DE', 2026);
    const dates = holidays.map((holiday) => holiday.date);
    assert.deepEqual(dates, [...dates].sort());
  });

  it('rejects unsupported years and countries', () => {
    assert.throws(() => holidaysForYear('US', 2025), /2026-2027/);
    assert.throws(() => holidaysForYear('ZZ', 2026), /Unknown country/);
  });

  it('resolves country aliases and removes duplicates', () => {
    assert.equal(resolveCountries('all').length, 9);
    assert.deepEqual(resolveCountries(['US', 'us', 'CN']), ['US', 'CN']);
    assert.throws(() => resolveCountries(['XX']), /Unknown country/);
  });

  it('filters holidays to an inclusive date range', () => {
    const holidays = holidaysInRange(['US'], '2026-12-24', '2026-12-26');
    assert.equal(holidays.length, 1);
    assert.equal(holidays[0].date, '2026-12-25');
  });

  it('classifies holidays as on-duty or off-duty for a schedule', () => {
    const schedule = buildSchedule({ patternId: 'two_on_two_off_12h', startDate: '2026-12-24', days: 3 });
    const result = checkHolidayCollisions({ countries: ['US', 'UK'], schedule });
    assert.equal(result.holidayCount, 3);
    assert.equal(result.onDutyCount, 2);
    assert.equal(result.offCount, 1);
    assert.equal(result.onDuty[0].dutyStatus, 'on_duty');
    const boxing = result.holidays.find((holiday) => holiday.name === 'Boxing Day');
    assert.equal(boxing.dutyStatus, 'off');
    assert.equal(result.byCountry.UK.total, 2);
    assert.match(result.disclaimer, /verify/i);
  });

  it('returns an empty collision list when no holiday falls in range', () => {
    const schedule = buildSchedule({ patternId: 'nurse_3x12', startDate: '2026-06-01', endDate: '2026-06-05' });
    const result = checkHolidayCollisions({ countries: ['US'], schedule });
    assert.equal(result.holidayCount, 0);
    assert.deepEqual(result.onDuty, []);
  });
});
