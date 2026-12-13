import { MINUTE_MS, msToDateAndTime, parseISODate } from './dates.js';
import { SLEEP_DISCLAIMER } from './constants.js';
import { shiftWindow } from './schedule.js';
import { ToolInputError } from './validate.js';

const ANCHOR_HOURS = 4;
const WIND_DOWN_MINUTES = 30;

function windowOf(startMs, endMs) {
  return {
    start: msToDateAndTime(startMs),
    end: msToDateAndTime(endMs),
    durationMinutes: Math.round((endMs - startMs) / MINUTE_MS),
  };
}

export function planNightShiftSleep({
  startDate,
  nights = 3,
  shiftStart = '19:00',
  shiftHours = 12,
  commuteMinutes = 30,
  napMinutes = 25,
}) {
  parseISODate(startDate);
  if (!Number.isInteger(nights) || nights < 1 || nights > 14) {
    throw new ToolInputError('nights must be an integer between 1 and 14.');
  }
  if (!Number.isFinite(shiftHours) || shiftHours < 8 || shiftHours > 24) {
    throw new ToolInputError('shiftHours must be between 8 and 24.');
  }
  if (!Number.isInteger(commuteMinutes) || commuteMinutes < 0 || commuteMinutes > 180) {
    throw new ToolInputError('commuteMinutes must be an integer between 0 and 180.');
  }
  if (!Number.isInteger(napMinutes) || napMinutes < 10 || napMinutes > 45) {
    throw new ToolInputError('napMinutes must be an integer between 10 and 45.');
  }

  const details = [];
  for (let index = 0; index < nights; index += 1) {
    const date = new Date(Date.parse(`${startDate}T00:00:00Z`) + index * 86_400_000)
      .toISOString()
      .slice(0, 10);
    const shift = shiftWindow(date, { start: shiftStart, hours: shiftHours, category: 'night', label: 'Night' });
    const arrivalHomeMs = shift.endMs + commuteMinutes * MINUTE_MS;
    const anchorStartMs = arrivalHomeMs + WIND_DOWN_MINUTES * MINUTE_MS;
    const anchorEndMs = anchorStartMs + ANCHOR_HOURS * 60 * MINUTE_MS;
    const napEndMs = shift.startMs - 90 * MINUTE_MS;
    const napStartMs = napEndMs - napMinutes * MINUTE_MS;
    const caffeineCutoffMs = anchorStartMs - 8 * 60 * MINUTE_MS;
    const brightEndMs = shift.startMs + Math.floor((shiftHours * 60) / 2) * MINUTE_MS;
    const dimStartMs = anchorStartMs - 2 * 60 * MINUTE_MS;

    details.push({
      nightIndex: index + 1,
      date,
      shift: windowOf(shift.startMs, shift.endMs),
      commuteHome: windowOf(shift.endMs, arrivalHomeMs),
      anchorSleep: {
        ...windowOf(anchorStartMs, anchorEndMs),
        hours: ANCHOR_HOURS,
        note: 'Protect this same 4-hour block on workdays and rest days.',
      },
      preShiftNap: {
        ...windowOf(napStartMs, napEndMs),
        minutes: napMinutes,
        note: 'Keep the nap short to limit grogginess after waking.',
      },
      caffeineCutoff: {
        ...msToDateAndTime(caffeineCutoffMs),
        note: 'Stop caffeine around this time before the anchor sleep block.',
      },
      lightPlan: {
        brightLight: windowOf(shift.startMs, brightEndMs),
        dimLightFrom: msToDateAndTime(dimStartMs),
        sunglassesOnCommuteHome: true,
      },
    });
  }

  return {
    startDate,
    nightCount: nights,
    settings: { shiftStart, shiftHours, commuteMinutes, napMinutes },
    anchorWindowTemplate: {
      sleepHours: ANCHOR_HOURS,
      windDownMinutes: WIND_DOWN_MINUTES,
      consistency: 'Keep the anchor block within about one hour on every day of the block.',
    },
    nights: details,
    guidance: [
      'Protect a consistent 4-hour anchor sleep block each day, including days off.',
      'Take a 20-30 minute nap before the shift when practical, finishing at least 90 minutes before start.',
      'Stop caffeine about 8 hours before the anchor sleep block.',
      'Seek bright light early in the shift and reduce light in the two hours before sleep.',
      'Wear sunglasses on the commute home and arrange a safe ride if you feel sleepy.',
    ],
    disclaimer: SLEEP_DISCLAIMER,
  };
}
