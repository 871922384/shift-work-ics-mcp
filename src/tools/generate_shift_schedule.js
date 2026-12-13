import { buildSchedule } from '../lib/schedule.js';
import { SCHEDULING_DISCLAIMER } from '../lib/constants.js';
import { asObject, intField, stringField } from '../lib/validate.js';

export default {
  name: 'generate_shift_schedule',
  title: 'Generate a day-by-day shift schedule',
  description:
    'Computes a day-by-day schedule for a shift pattern between a start date and an end date (or a day count up to 366). Returns every date with shift code, label, start/end time, scheduled hours, plus day-shift, night-shift, off-day, weekend, and total scheduled-hour counts. This is a planning template only and performs no monetary calculations.',
  inputSchema: {
    type: 'object',
    properties: {
      pattern: {
        type: 'string',
        description: 'Pattern id from list_shift_patterns, for example "pitman_223" or "custom".',
      },
      customCycle: {
        type: 'string',
        description: 'Required only for pattern "custom". Codes D (day, 12h), N (night, 12h), O (off), e.g. "DDNNOOO".',
      },
      startDate: {
        type: 'string',
        description: 'First day of the schedule in YYYY-MM-DD format.',
      },
      days: {
        type: 'integer',
        minimum: 1,
        maximum: 366,
        description: 'Number of days to generate. Provide this or endDate.',
      },
      endDate: {
        type: 'string',
        description: 'Last day of the schedule in YYYY-MM-DD format. Provide this or days.',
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

    const schedule = buildSchedule({ patternId: pattern, customCycle, startDate, days, endDate });
    return { ...schedule, disclaimer: SCHEDULING_DISCLAIMER };
  },
};
