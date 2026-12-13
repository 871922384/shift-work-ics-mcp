import { buildSchedule } from '../lib/schedule.js';
import { summarizeSchedule } from '../lib/metrics.js';
import { SCHEDULING_DISCLAIMER } from '../lib/constants.js';
import { asObject, intField, stringField } from '../lib/validate.js';

export default {
  name: 'summarize_shift_hours',
  title: 'Summarize scheduled shift hours and rest',
  description:
    'Computes scheduling metrics for a pattern and date range: monthly and total scheduled day hours, night hours, weekend shifts, average weekly hours, longest night-shift streak, longest work streak, and every rest interval between shifts (minimum, average, maximum, and count under 11 hours). Pure scheduling math; no monetary calculations.',
  inputSchema: {
    type: 'object',
    properties: {
      pattern: { type: 'string', description: 'Pattern id from list_shift_patterns, or "custom".' },
      customCycle: { type: 'string', description: 'Required only for pattern "custom", e.g. "DDNNOOO".' },
      startDate: { type: 'string', description: 'First day in YYYY-MM-DD format.' },
      days: { type: 'integer', minimum: 1, maximum: 366, description: 'Number of days. Provide this or endDate.' },
      endDate: { type: 'string', description: 'Last day in YYYY-MM-DD format. Provide this or days.' },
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
    return { ...summarizeSchedule(schedule), disclaimer: SCHEDULING_DISCLAIMER };
  },
};
