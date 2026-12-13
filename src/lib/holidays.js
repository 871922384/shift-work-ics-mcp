import { addDaysISO, parseISODate } from './dates.js';
import { HOLIDAY_DISCLAIMER } from './constants.js';
import { ToolInputError } from './validate.js';

export const SUPPORTED_YEARS = Object.freeze([2026, 2027]);

export const COUNTRY_NAMES = Object.freeze({
  US: 'United States',
  UK: 'United Kingdom',
  CA: 'Canada',
  AU: 'Australia',
  DE: 'Germany',
  FR: 'France',
  JP: 'Japan',
  KR: 'South Korea',
  CN: 'China',
});

export const COUNTRY_CODES = Object.freeze(Object.keys(COUNTRY_NAMES));

const pad = (value) => String(value).padStart(2, '0');
const iso = (year, month, day) => `${year}-${pad(month)}-${pad(day)}`;

export function easterSunday(year) {
  const a = year % 19;
  const b = Math.floor(year / 100);
  const c = year % 100;
  const d = Math.floor(b / 4);
  const e = b % 4;
  const f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4);
  const k = c % 4;
  const l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 254);
  const month = Math.floor((h + l - 7 * m + 114) / 31);
  const day = ((h + l - 7 * m + 114) % 31) + 1;
  return iso(year, month, day);
}

function nthWeekday(year, month, weekday, nth) {
  const first = new Date(Date.UTC(year, month - 1, 1));
  const offset = (weekday - first.getUTCDay() + 7) % 7;
  return iso(year, month, 1 + offset + (nth - 1) * 7);
}

function lastWeekday(year, month, weekday) {
  const last = new Date(Date.UTC(year, month, 0));
  const offset = (last.getUTCDay() - weekday + 7) % 7;
  return iso(year, month, last.getUTCDate() - offset);
}

function mondayBefore(year, month, day) {
  let current = addDaysISO(iso(year, month, day), -1);
  while (new Date(`${current}T00:00:00Z`).getUTCDay() !== 1) {
    current = addDaysISO(current, -1);
  }
  return current;
}

const LUNAR_TABLE = Object.freeze({
  2026: {
    springFestival: ['2026-02-17', '2026-02-18', '2026-02-19'],
    seollal: ['2026-02-16', '2026-02-17', '2026-02-18'],
    buddha: '2026-05-24',
    dragonBoat: '2026-06-19',
    chuseok: ['2026-09-24', '2026-09-25', '2026-09-26'],
    midAutumn: '2026-09-25',
    qingming: '2026-04-05',
    japanVernal: '2026-03-20',
    japanAutumnal: '2026-09-23',
  },
  2027: {
    springFestival: ['2027-02-06', '2027-02-07', '2027-02-08'],
    seollal: ['2027-02-05', '2027-02-06', '2027-02-07'],
    buddha: '2027-05-13',
    dragonBoat: '2027-06-09',
    chuseok: ['2027-09-14', '2027-09-15', '2027-09-16'],
    midAutumn: '2027-09-15',
    qingming: '2027-04-05',
    japanVernal: '2027-03-21',
    japanAutumnal: '2027-09-23',
  },
});

function lunar(year, key) {
  const table = LUNAR_TABLE[year];
  if (!table) throw new ToolInputError(`Lunar calendar data is not bundled for ${year}.`);
  return table[key];
}

function builders(year) {
  const easter = easterSunday(year);
  const goodFriday = addDaysISO(easter, -2);
  const easterMonday = addDaysISO(easter, 1);
  const easterSaturday = addDaysISO(easter, -1);
  const ascension = addDaysISO(easter, 39);
  const whitMonday = addDaysISO(easter, 50);

  return {
    US: () => [
      [iso(year, 1, 1), 'New Year\'s Day', 'fixed'],
      [nthWeekday(year, 1, 1, 3), 'Martin Luther King Jr. Day', 'floating'],
      [nthWeekday(year, 2, 1, 3), 'Presidents\' Day', 'floating'],
      [lastWeekday(year, 5, 1), 'Memorial Day', 'floating'],
      [iso(year, 6, 19), 'Juneteenth', 'fixed'],
      [iso(year, 7, 4), 'Independence Day', 'fixed'],
      [nthWeekday(year, 9, 1, 1), 'Labor Day', 'floating'],
      [nthWeekday(year, 10, 1, 2), 'Columbus Day', 'floating'],
      [iso(year, 11, 11), 'Veterans Day', 'fixed'],
      [nthWeekday(year, 11, 4, 4), 'Thanksgiving Day', 'floating'],
      [iso(year, 12, 25), 'Christmas Day', 'fixed'],
    ],
    UK: () => [
      [iso(year, 1, 1), 'New Year\'s Day', 'fixed'],
      [goodFriday, 'Good Friday', 'easter'],
      [easterMonday, 'Easter Monday', 'easter'],
      [nthWeekday(year, 5, 1, 1), 'Early May bank holiday', 'floating'],
      [lastWeekday(year, 5, 1), 'Spring bank holiday', 'floating'],
      [lastWeekday(year, 8, 1), 'Summer bank holiday', 'floating'],
      [iso(year, 12, 25), 'Christmas Day', 'fixed'],
      [iso(year, 12, 26), 'Boxing Day', 'fixed'],
    ],
    CA: () => [
      [iso(year, 1, 1), 'New Year\'s Day', 'fixed'],
      [goodFriday, 'Good Friday', 'easter'],
      [mondayBefore(year, 5, 25), 'Victoria Day', 'floating'],
      [iso(year, 7, 1), 'Canada Day', 'fixed'],
      [nthWeekday(year, 9, 1, 1), 'Labour Day', 'floating'],
      [iso(year, 9, 30), 'National Day for Truth and Reconciliation', 'fixed'],
      [nthWeekday(year, 10, 1, 2), 'Thanksgiving', 'floating'],
      [iso(year, 11, 11), 'Remembrance Day', 'fixed'],
      [iso(year, 12, 25), 'Christmas Day', 'fixed'],
      [iso(year, 12, 26), 'Boxing Day', 'fixed'],
    ],
    AU: () => [
      [iso(year, 1, 1), 'New Year\'s Day', 'fixed'],
      [iso(year, 1, 26), 'Australia Day', 'fixed'],
      [goodFriday, 'Good Friday', 'easter'],
      [easterSaturday, 'Easter Saturday', 'easter'],
      [easterMonday, 'Easter Monday', 'easter'],
      [iso(year, 4, 25), 'Anzac Day', 'fixed'],
      [iso(year, 12, 25), 'Christmas Day', 'fixed'],
      [iso(year, 12, 26), 'Boxing Day', 'fixed'],
    ],
    DE: () => [
      [iso(year, 1, 1), 'New Year\'s Day', 'fixed'],
      [goodFriday, 'Good Friday', 'easter'],
      [easterMonday, 'Easter Monday', 'easter'],
      [iso(year, 5, 1), 'Labour Day', 'fixed'],
      [ascension, 'Ascension Day', 'easter'],
      [whitMonday, 'Whit Monday', 'easter'],
      [iso(year, 10, 3), 'German Unity Day', 'fixed'],
      [iso(year, 12, 25), 'Christmas Day', 'fixed'],
      [iso(year, 12, 26), 'Second Christmas Day', 'fixed'],
    ],
    FR: () => [
      [iso(year, 1, 1), 'New Year\'s Day', 'fixed'],
      [easterMonday, 'Easter Monday', 'easter'],
      [iso(year, 5, 1), 'Labour Day', 'fixed'],
      [iso(year, 5, 8), 'Victory in Europe Day', 'fixed'],
      [ascension, 'Ascension Day', 'easter'],
      [whitMonday, 'Whit Monday', 'easter'],
      [iso(year, 7, 14), 'Bastille Day', 'fixed'],
      [iso(year, 8, 15), 'Assumption of Mary', 'fixed'],
      [iso(year, 11, 1), 'All Saints\' Day', 'fixed'],
      [iso(year, 11, 11), 'Armistice Day', 'fixed'],
      [iso(year, 12, 25), 'Christmas Day', 'fixed'],
    ],
    JP: () => [
      [iso(year, 1, 1), 'New Year\'s Day', 'fixed'],
      [nthWeekday(year, 1, 1, 2), 'Coming of Age Day', 'floating'],
      [iso(year, 2, 11), 'National Foundation Day', 'fixed'],
      [iso(year, 2, 23), 'Emperor\'s Birthday', 'fixed'],
      [lunar(year, 'japanVernal'), 'Vernal Equinox Day', 'lunar'],
      [iso(year, 4, 29), 'Showa Day', 'fixed'],
      [iso(year, 5, 3), 'Constitution Memorial Day', 'fixed'],
      [iso(year, 5, 4), 'Greenery Day', 'fixed'],
      [iso(year, 5, 5), 'Children\'s Day', 'fixed'],
      [nthWeekday(year, 7, 1, 3), 'Marine Day', 'floating'],
      [iso(year, 8, 11), 'Mountain Day', 'fixed'],
      [nthWeekday(year, 9, 1, 3), 'Respect for the Aged Day', 'floating'],
      [lunar(year, 'japanAutumnal'), 'Autumnal Equinox Day', 'lunar'],
      [nthWeekday(year, 10, 1, 2), 'Sports Day', 'floating'],
      [iso(year, 11, 3), 'Culture Day', 'fixed'],
      [iso(year, 11, 23), 'Labor Thanksgiving Day', 'fixed'],
    ],
    KR: () => [
      [iso(year, 1, 1), 'New Year\'s Day', 'fixed'],
      ...lunar(year, 'seollal').map((date) => [date, 'Seollal (Korean New Year)', 'lunar']),
      [iso(year, 3, 1), 'Independence Movement Day', 'fixed'],
      [iso(year, 5, 5), 'Children\'s Day', 'fixed'],
      [lunar(year, 'buddha'), 'Buddha\'s Birthday', 'lunar'],
      [iso(year, 6, 6), 'Memorial Day', 'fixed'],
      [iso(year, 8, 15), 'Liberation Day', 'fixed'],
      ...lunar(year, 'chuseok').map((date) => [date, 'Chuseok (Korean Thanksgiving)', 'lunar']),
      [iso(year, 10, 3), 'National Foundation Day', 'fixed'],
      [iso(year, 10, 9), 'Hangul Day', 'fixed'],
      [iso(year, 12, 25), 'Christmas Day', 'fixed'],
    ],
    CN: () => [
      [iso(year, 1, 1), 'New Year\'s Day', 'fixed'],
      ...lunar(year, 'springFestival').map((date) => [date, 'Spring Festival (statutory days)', 'lunar']),
      [lunar(year, 'qingming'), 'Qingming Festival', 'lunar'],
      [iso(year, 5, 1), 'Labour Day', 'fixed'],
      [lunar(year, 'dragonBoat'), 'Dragon Boat Festival', 'lunar'],
      [lunar(year, 'midAutumn'), 'Mid-Autumn Festival', 'lunar'],
      [iso(year, 10, 1), 'National Day', 'fixed'],
      [iso(year, 10, 2), 'National Day holiday', 'fixed'],
      [iso(year, 10, 3), 'National Day holiday', 'fixed'],
    ],
  };
}

export function holidaysForYear(country, year) {
  if (!COUNTRY_CODES.includes(country)) {
    throw new ToolInputError(`Unknown country "${country}". Supported: ${COUNTRY_CODES.join(', ')}.`);
  }
  if (!SUPPORTED_YEARS.includes(year)) {
    throw new ToolInputError(`Holiday data is bundled for ${SUPPORTED_YEARS.join('-')} only.`);
  }
  const list = builders(year)[country]();
  return list
    .map(([date, name, kind]) => ({
      country,
      countryName: COUNTRY_NAMES[country],
      date,
      name,
      kind,
    }))
    .sort((a, b) => a.date.localeCompare(b.date) || a.name.localeCompare(b.name));
}

export function resolveCountries(input) {
  if (input === 'all' || input === undefined || input === null) return [...COUNTRY_CODES];
  const values = Array.isArray(input) ? input : [input];
  if (values.length === 0) throw new ToolInputError('countries must not be empty.');
  const normalized = values.map((value) => {
    if (typeof value !== 'string') throw new ToolInputError('Each country must be a string code.');
    const code = value.trim().toUpperCase();
    if (code === 'ALL') return [...COUNTRY_CODES];
    if (!COUNTRY_CODES.includes(code)) {
      throw new ToolInputError(`Unknown country "${value}". Supported: ${COUNTRY_CODES.join(', ')} or "all".`);
    }
    return [code];
  }).flat();
  return [...new Set(normalized)];
}

export function holidaysInRange(countries, startDate, endDate) {
  parseISODate(startDate);
  parseISODate(endDate);
  const startYear = Number(startDate.slice(0, 4));
  const endYear = Number(endDate.slice(0, 4));
  const result = [];
  for (let year = startYear; year <= endYear; year += 1) {
    if (!SUPPORTED_YEARS.includes(year)) continue;
    for (const country of countries) {
      for (const holiday of holidaysForYear(country, year)) {
        if (holiday.date >= startDate && holiday.date <= endDate) result.push(holiday);
      }
    }
  }
  return result.sort(
    (a, b) => a.date.localeCompare(b.date) || a.country.localeCompare(b.country) || a.name.localeCompare(b.name),
  );
}

export function checkHolidayCollisions({ countries, schedule }) {
  const resolved = resolveCountries(countries);
  const holidayList = holidaysInRange(resolved, schedule.range.startDate, schedule.range.endDate);
  const dayMap = new Map(schedule.days.map((day) => [day.date, day]));

  const holidays = holidayList.map((holiday) => {
    const day = dayMap.get(holiday.date);
    const onDuty = Boolean(day && day.category !== 'off');
    return {
      ...holiday,
      dutyStatus: onDuty ? 'on_duty' : 'off',
      shift: day
        ? {
            label: day.label,
            category: day.category,
            hours: day.hours,
            startTime: day.startTime,
            endTime: day.endTime,
          }
        : null,
    };
  });

  const onDuty = holidays.filter((holiday) => holiday.dutyStatus === 'on_duty');
  const off = holidays.filter((holiday) => holiday.dutyStatus === 'off');
  const byCountry = {};
  for (const country of resolved) {
    byCountry[country] = {
      countryName: COUNTRY_NAMES[country],
      total: holidays.filter((holiday) => holiday.country === country).length,
      onDuty: onDuty.filter((holiday) => holiday.country === country).length,
    };
  }

  return {
    countries: resolved.map((code) => ({ code, name: COUNTRY_NAMES[code] })),
    range: schedule.range,
    holidayCount: holidays.length,
    onDutyCount: onDuty.length,
    offCount: off.length,
    holidays,
    onDuty,
    off,
    byCountry,
    disclaimer: HOLIDAY_DISCLAIMER,
  };
}
