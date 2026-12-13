import { createHash } from 'node:crypto';
import { buildSchedule } from './schedule.js';
import { SITE_URL, PRODID } from './constants.js';
import { ToolInputError } from './validate.js';

const MAX_LINE_OCTETS = 75;

export function escapeICSText(value) {
  return String(value)
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r\n|\r|\n/g, '\\n');
}

export function foldLine(line) {
  const characters = Array.from(String(line));
  const lines = [];
  let current = '';
  let octets = 0;
  for (const character of characters) {
    const size = Buffer.byteLength(character, 'utf8');
    if (octets + size > MAX_LINE_OCTETS) {
      lines.push(current);
      current = ` ${character}`;
      octets = 1 + size;
    } else {
      current += character;
      octets += size;
    }
  }
  lines.push(current);
  return lines.join('\r\n');
}

export function icsTimestamp(dateISO, timeHHMM = '00:00', utc = false) {
  const compact = dateISO.replaceAll('-', '');
  const time = timeHHMM.replace(':', '');
  return `${compact}T${time}00${utc ? 'Z' : ''}`;
}

export function icsUid(patternId, dateISO, code) {
  const digest = createHash('sha256')
    .update(`${patternId}|${dateISO}|${code}|v1`)
    .digest('hex')
    .slice(0, 16);
  return `shift-${dateISO.replaceAll('-', '')}-${code}-${digest}@shift-work-ics-mcp`;
}

export function generateICS({
  patternId,
  customCycle,
  startDate,
  days,
  endDate,
  calendarName = 'Shift schedule (JiPaiBan)',
  reminderMinutesBefore = 60,
  includeAlarms = true,
}) {
  const schedule = buildSchedule({ patternId, customCycle, startDate, days, endDate });
  if (!Number.isInteger(reminderMinutesBefore) || reminderMinutesBefore < 0 || reminderMinutesBefore > 1440) {
    throw new ToolInputError('reminderMinutesBefore must be an integer between 0 and 1440.');
  }
  if (typeof calendarName !== 'string' || calendarName.trim().length === 0) {
    throw new ToolInputError('calendarName must be a non-empty string.');
  }

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:${PRODID}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeICSText(calendarName)}`,
    'X-WR-CALDESC:Shift-work template generated offline by the JiPaiBan shift-work MCP server.',
  ];

  const stamp = icsTimestamp(startDate, '00:00', true);
  let eventCount = 0;

  for (const day of schedule.days) {
    if (day.category === 'off') continue;
    eventCount += 1;
    const uid = icsUid(schedule.pattern.id, day.date, day.code);
    const description = [
      `Pattern: ${schedule.pattern.name}`,
      `Shift: ${day.label} (${day.hours}h)`,
      `Scheduled start: ${day.date} ${day.startTime}`,
      `Scheduled end: ${day.endDate} ${day.endTime}`,
      `Template source: ${SITE_URL}`,
      'Template only; confirm with your manager before relying on it.',
    ].join('\n');

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${stamp}`);
    lines.push(`DTSTART:${icsTimestamp(day.date, day.startTime)}`);
    lines.push(`DTEND:${icsTimestamp(day.endDate, day.endTime)}`);
    lines.push(`SUMMARY:${escapeICSText(`${day.label} (${day.hours}h) - ${schedule.pattern.name}`)}`);
    lines.push(`DESCRIPTION:${escapeICSText(description)}`);
    lines.push('CATEGORIES:Shift');
    lines.push('TRANSP:OPAQUE');
    if (includeAlarms && reminderMinutesBefore > 0) {
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeICSText(`${day.label} shift starts in ${reminderMinutesBefore} minutes`)}`);
      lines.push(`TRIGGER:-PT${reminderMinutesBefore}M`);
      lines.push('END:VALARM');
    }
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');

  const ics = `${lines.map(foldLine).join('\r\n')}\r\n`;

  return {
    ics,
    meta: {
      calendarName,
      eventCount,
      lineCount: ics.split('\r\n').length - 1,
      bytes: Buffer.byteLength(ics, 'utf8'),
      crlf: true,
      foldedAtOctets: MAX_LINE_OCTETS,
      uidScheme: 'sha256(pattern|date|code)[0:16]',
      timeMode: 'floating local time (no timezone suffix)',
      alarmsIncluded: includeAlarms && reminderMinutesBefore > 0,
      reminderMinutesBefore: includeAlarms ? reminderMinutesBefore : 0,
    },
  };
}
