import { generateICS } from '../lib/ics.js';
import { SCHEDULING_DISCLAIMER } from '../lib/constants.js';
import { asObject, booleanField, intField, stringField } from '../lib/validate.js';

export default {
  name: 'export_shift_ics',
  title: 'Export a schedule as RFC 5545 .ics',
  description:
    'Generates a valid RFC 5545 iCalendar document (CRLF line endings, 75-octet line folding, escaped text, deterministic SHA-256-based UIDs, floating local times, optional VALARM reminders) for all working shifts in a date range. The resulting .ics text can be imported into Apple Calendar, Google Calendar, Outlook, or any compliant calendar app.',
  inputSchema: {
    type: 'object',
    properties: {
      pattern: { type: 'string', description: 'Pattern id from list_shift_patterns, or "custom".' },
      customCycle: {
        type: 'string',
        description: 'Required only for pattern "custom". Codes D, N, O, e.g. "DDNNOOO".',
      },
      startDate: { type: 'string', description: 'First day in YYYY-MM-DD format.' },
      days: { type: 'integer', minimum: 1, maximum: 366, description: 'Number of days. Provide this or endDate.' },
      endDate: { type: 'string', description: 'Last day in YYYY-MM-DD format. Provide this or days.' },
      calendarName: {
        type: 'string',
        description: 'Calendar display name written to X-WR-CALNAME. Defaults to "Shift schedule (JiPaiBan)".',
      },
      reminderMinutesBefore: {
        type: 'integer',
        minimum: 0,
        maximum: 1440,
        description: 'Minutes before each shift for a display alarm. Use 0 to omit alarms. Default 60.',
      },
      includeAlarms: {
        type: 'boolean',
        description: 'Set false to suppress VALARM blocks entirely. Default true.',
      },
    },
    required: ['pattern', 'startDate'],
    additionalProperties: false,
  },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async (raw) => {
    const args = asObject(raw);
    const pattern = stringField(args, 'pattern', { required: true, max: 40 });
    const customCycle = stringField(args, 'customCycle', { max: 80 });
    const startDate = stringField(args, 'startDate', { required: true, max: 10 });
    const days = intField(args, 'days', { min: 1, max: 366 });
    const endDate = stringField(args, 'endDate', { max: 10 });
    const calendarName = stringField(args, 'calendarName', { max: 120 });
    const reminderMinutesBefore = intField(args, 'reminderMinutesBefore', { min: 0, max: 1440, fallback: 60 });
    const includeAlarms = booleanField(args, 'includeAlarms', true);

    const result = generateICS({
      patternId: pattern,
      customCycle,
      startDate,
      days,
      endDate,
      calendarName: calendarName || 'Shift schedule (JiPaiBan)',
      reminderMinutesBefore,
      includeAlarms,
    });

    return {
      ...result,
      importHint: 'Save the "ics" string as a UTF-8 .ics file, then open it with your calendar app or use File > Import.',
      disclaimer: SCHEDULING_DISCLAIMER,
    };
  },
};
