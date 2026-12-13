import {
  DAY_MS,
  MINUTE_MS,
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
  weekdayIndex,
  weekdayName,
} from './dates.js';
import { describePattern, getPattern } from './patterns.js';
import { ToolInputError } from './validate.js';

export function resolveRange({ startDate, days, endDate, maxDays = 366 }) {
  parseISODate(startDate);
  if (days !== undefined && endDate !== undefined) {
    throw new ToolInputError('Provide either days or endDate, not both.');
  }
  if (endDate !== undefined) {
    parseISODate(endDate);
    const span = diffDaysISO(startDate, endDate) + 1;
    if (span < 1) throw new ToolInputError('endDate must be on or after startDate.');
    if (span > maxDays) throw new ToolInputError(`Date range cannot exceed ${maxDays} days.`);
    return { days: span, endDate };
  }
  if (!Number.isInteger(days)) {
    throw new ToolInputError('Provide days (1-366) or an endDate.');
  }
  if (days < 1 || days > maxDays) {
    throw new ToolInputError(`days must be between 1 and ${maxDays}.`);
  }
  return { days, endDate: addDaysISO(startDate, days - 1) };
}

export function shiftWindow(isoDate, shiftType) {
  if (shiftType.category === 'off' || !shiftType.start || shiftType.hours === 0) {
    return { startDate: isoDate, startTime: null, endDate: isoDate, endTime: null, startMs: null, endMs: null };
  }
  const startMinutes = hhmmToMinutes(shiftType.start);
  const startMs = dateTimeMs(isoDate, shiftType.start);
  const endMs = startMs + shiftType.hours * 60 * MINUTE_MS;
  const endDayStart = Math.floor(endMs / DAY_MS) * DAY_MS;
  const endMinutes = Math.floor((endMs - endDayStart) / MINUTE_MS);
  return {
    startDate: isoDate,
    startTime: shiftType.start,
    endDate: new Date(endDayStart).toISOString().slice(0, 10),
    endTime: minutesToHHMM(endMinutes),
    startMs,
    endMs,
    crossesMidnight: endDayStart !== dateTimeMs(isoDate, '00:00'),
    startMinutes,
  };
}

export function buildSchedule({ patternId, customCycle, startDate, days, endDate }) {
  const pattern = getPattern(patternId, customCycle);
  const range = resolveRange({ startDate, days, endDate });
  const dates = eachISO(startDate, range.days);
  const summary = { dayShifts: 0, nightShifts: 0, offDays: 0, totalScheduledHours: 0, weekendShifts: 0 };

  const entries = dates.map((date, index) => {
    const cycleIndex = index % pattern.cycleDays;
    const code = pattern.cycle[cycleIndex];
    const shiftType = pattern.shiftTypes[code];
    if (!shiftType) {
      throw new ToolInputError(`Pattern "${pattern.id}" has no definition for shift code "${code}".`);
    }
    const window = shiftWindow(date, shiftType);
    if (shiftType.category === 'day') summary.dayShifts += 1;
    else if (shiftType.category === 'night') summary.nightShifts += 1;
    else summary.offDays += 1;
    if (shiftType.category !== 'off') {
      summary.totalScheduledHours += shiftType.hours;
      if (isWeekendISO(date)) summary.weekendShifts += 1;
    }
    return {
      date,
      weekday: weekdayName(date),
      weekdayIndex: weekdayIndex(date),
      cycleDay: cycleIndex + 1,
      code,
      label: shiftType.label,
      category: shiftType.category,
      startTime: window.startTime,
      endTime: window.endTime,
      endDate: window.endDate,
      hours: shiftType.hours,
      startMs: window.startMs,
      endMs: window.endMs,
      isWeekend: isWeekendISO(date),
    };
  });

  summary.totalScheduledHours = formatHours(summary.totalScheduledHours);
  summary.averageHoursPerWeek = Math.round((summary.totalScheduledHours / range.days) * 7 * 100) / 100;

  return {
    pattern: describePattern(pattern),
    range: {
      startDate,
      endDate: range.endDate,
      days: range.days,
    },
    days: entries,
    summary,
    webLink: 'https://jipaiban.junshian.cn/',
  };
}

export function scheduleStatusMap(schedule) {
  const map = new Map();
  for (const day of schedule.days) {
    map.set(day.date, day);
  }
  return map;
}

export function shiftDateTime(day) {
  if (day.category === 'off') return null;
  return {
    start: msToDateAndTime(day.startMs),
    end: msToDateAndTime(day.endMs),
  };
}
