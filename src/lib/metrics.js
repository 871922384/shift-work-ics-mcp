import { MINUTE_MS, formatHours } from './dates.js';

function round(value) {
  return Math.round(value * 100) / 100;
}

export function summarizeSchedule(schedule) {
  const worked = schedule.days.filter((day) => day.category !== 'off');
  const nights = schedule.days.filter((day) => day.category === 'night');

  let dayHours = 0;
  let nightHours = 0;
  let weekendShifts = 0;
  let weekendHours = 0;
  const months = new Map();

  for (const day of worked) {
    if (day.category === 'night') nightHours += day.hours;
    else dayHours += day.hours;
    if (day.isWeekend) {
      weekendShifts += 1;
      weekendHours += day.hours;
    }
    const key = day.date.slice(0, 7);
    if (!months.has(key)) {
      months.set(key, { month: key, shifts: 0, dayHours: 0, nightHours: 0, totalHours: 0 });
    }
    const bucket = months.get(key);
    bucket.shifts += 1;
    bucket.totalHours += day.hours;
    if (day.category === 'night') bucket.nightHours += day.hours;
    else bucket.dayHours += day.hours;
  }

  const rests = [];
  for (let i = 1; i < worked.length; i += 1) {
    const previous = worked[i - 1];
    const next = worked[i];
    const restHours = (next.startMs - previous.endMs) / (60 * MINUTE_MS);
    rests.push({
      fromDate: previous.date,
      toDate: next.date,
      restHours: round(restHours),
      underElevenHours: restHours < 11,
    });
  }

  let maxNightStreak = 0;
  let nightStreak = 0;
  let maxWorkStreak = 0;
  let workStreak = 0;
  let previousDate = null;
  for (const day of schedule.days) {
    const consecutive = previousDate ? day.date === nextISO(previousDate) : false;
    if (day.category === 'night') {
      nightStreak = consecutive && scheduleDayCategory(schedule, previousDate) === 'night' ? nightStreak + 1 : 1;
      maxNightStreak = Math.max(maxNightStreak, nightStreak);
    } else {
      nightStreak = 0;
    }
    if (day.category !== 'off') {
      workStreak = consecutive ? workStreak + 1 : 1;
      maxWorkStreak = Math.max(maxWorkStreak, workStreak);
    } else {
      workStreak = 0;
    }
    previousDate = day.date;
  }

  const restValues = rests.map((rest) => rest.restHours);
  const totalHours = formatHours(dayHours + nightHours);

  return {
    range: schedule.range,
    pattern: schedule.pattern,
    shifts: worked.length,
    dayShifts: schedule.summary.dayShifts,
    nightShifts: schedule.summary.nightShifts,
    offDays: schedule.summary.offDays,
    dayHours: formatHours(dayHours),
    nightHours: formatHours(nightHours),
    totalScheduledHours: totalHours,
    averageHoursPerWeek: schedule.range.days > 0
      ? round((totalHours / schedule.range.days) * 7)
      : 0,
    weekendShifts,
    weekendHours: formatHours(weekendHours),
    nightShiftShare: worked.length > 0 ? round((nights.length / worked.length) * 100) : 0,
    longestNightStreak: maxNightStreak,
    longestWorkStreak: maxWorkStreak,
    restIntervals: {
      count: rests.length,
      minHours: restValues.length ? Math.min(...restValues) : null,
      averageHours: restValues.length ? round(restValues.reduce((sum, value) => sum + value, 0) / restValues.length) : null,
      maxHours: restValues.length ? Math.max(...restValues) : null,
      underElevenHoursCount: rests.filter((rest) => rest.underElevenHours).length,
      detail: rests,
    },
    monthly: [...months.values()]
      .sort((a, b) => a.month.localeCompare(b.month))
      .map((bucket) => ({
        ...bucket,
        dayHours: formatHours(bucket.dayHours),
        nightHours: formatHours(bucket.nightHours),
        totalHours: formatHours(bucket.totalHours),
      })),
    note: 'Scheduling metrics only: scheduled hours, rest gaps, and shift counts. No monetary or compensation calculations are performed.',
  };
}

function nextISO(dateISO) {
  const ms = Date.parse(`${dateISO}T00:00:00Z`) + 86_400_000;
  return new Date(ms).toISOString().slice(0, 10);
}

function scheduleDayCategory(schedule, dateISO) {
  const day = schedule.days.find((entry) => entry.date === dateISO);
  return day ? day.category : null;
}
