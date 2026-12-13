import { ToolInputError } from './validate.js';

export const DAY_MS = 86_400_000;
export const MINUTE_MS = 60_000;

export const WEEKDAY_NAMES = Object.freeze([
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
]);

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;
const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

function pad2(value) {
  return String(value).padStart(2, '0');
}

export function parseISODate(value) {
  if (typeof value !== 'string' || !ISO_DATE_RE.test(value)) {
    throw new ToolInputError(`Expected an ISO date (YYYY-MM-DD), received: ${JSON.stringify(value)}`);
  }
  const year = Number(value.slice(0, 4));
  const month = Number(value.slice(5, 7));
  const day = Number(value.slice(8, 10));
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    throw new ToolInputError(`Invalid calendar date: ${value}`);
  }
  return { year, month, day, iso: value, ms };
}

export function isoToUTC(value) {
  return parseISODate(value).ms;
}

export function utcToISO(ms) {
  const date = new Date(ms);
  return `${date.getUTCFullYear()}-${pad2(date.getUTCMonth() + 1)}-${pad2(date.getUTCDate())}`;
}

export function addDaysISO(value, amount) {
  const ms = isoToUTC(value) + amount * DAY_MS;
  return utcToISO(ms);
}

export function diffDaysISO(fromISO, toISO) {
  return Math.round((isoToUTC(toISO) - isoToUTC(fromISO)) / DAY_MS);
}

export function weekdayIndex(value) {
  return new Date(isoToUTC(value)).getUTCDay();
}

export function weekdayName(value) {
  return WEEKDAY_NAMES[weekdayIndex(value)];
}

export function isWeekendISO(value) {
  const day = weekdayIndex(value);
  return day === 0 || day === 6;
}

export function eachISO(startISO, count) {
  parseISODate(startISO);
  if (!Number.isInteger(count) || count < 1) {
    throw new ToolInputError('Day count must be a positive integer.');
  }
  const start = isoToUTC(startISO);
  const dates = [];
  for (let i = 0; i < count; i += 1) {
    dates.push(utcToISO(start + i * DAY_MS));
  }
  return dates;
}

export function hhmmToMinutes(value) {
  if (typeof value !== 'string' || !HHMM_RE.test(value)) {
    throw new ToolInputError(`Expected 24-hour time (HH:MM), received: ${JSON.stringify(value)}`);
  }
  return Number(value.slice(0, 2)) * 60 + Number(value.slice(3, 5));
}

export function minutesToHHMM(minutes) {
  const wrapped = ((Math.round(minutes) % 1440) + 1440) % 1440;
  return `${pad2(Math.floor(wrapped / 60))}:${pad2(wrapped % 60)}`;
}

export function formatHours(value) {
  return Math.round(value * 100) / 100;
}

export function dateTimeMs(isoDate, hhmm) {
  return isoToUTC(isoDate) + hhmmToMinutes(hhmm) * MINUTE_MS;
}

export function msToDateAndTime(ms) {
  const dayStart = Math.floor(ms / DAY_MS) * DAY_MS;
  const minutes = Math.floor((ms - dayStart) / MINUTE_MS);
  return { date: utcToISO(dayStart), time: minutesToHHMM(minutes) };
}

export function isoWeekKey(isoDate) {
  return isoDate.slice(0, 7);
}
