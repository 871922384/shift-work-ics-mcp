import { buildSchedule } from '../lib/schedule.js';
import { checkHolidayCollisions } from '../lib/holidays.js';
import { asObject, intField, stringField, ToolInputError } from '../lib/validate.js';

export default {
  name: 'check_holiday_collisions',
  title: 'Check holidays against on/off shift days',
  description:
    'Checks which 2026-2027 public holidays in the United States, United Kingdom, Canada, Australia, Germany, France, Japan, South Korea, and China fall on an ON-duty day versus an OFF-duty day for a generated shift schedule. Returns each holiday with its country, date, name, duty status, and shift details, plus per-country totals. Lunar and substitute dates are planning references and should be verified with official sources.',
  inputSchema: {
    type: 'object',
    properties: {
      countries: {
        description: 'A country code, an array of codes, or "all". Codes: US, UK, CA, AU, DE, FR, JP, KR, CN.',
        anyOf: [
          { type: 'string' },
          { type: 'array', items: { type: 'string' }, minItems: 1, maxItems: 9 },
        ],
      },
      pattern: { type: 'string', description: 'Pattern id from list_shift_patterns, or "custom".' },
      customCycle: { type: 'string', description: 'Required only for pattern "custom", e.g. "DDNNOOO".' },
      startDate: { type: 'string', description: 'First day in YYYY-MM-DD format.' },
      days: { type: 'integer', minimum: 1, maximum: 366, description: 'Number of days. Provide this or endDate.' },
      endDate: { type: 'string', description: 'Last day in YYYY-MM-DD format. Provide this or days.' },
    },
    required: ['countries', 'pattern', 'startDate'],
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
    if (args.countries === undefined) {
      throw new ToolInputError('countries is required. Use "all" or one or more of US, UK, CA, AU, DE, FR, JP, KR, CN.');
    }
    const pattern = stringField(args, 'pattern', { required: true, max: 40 });
    const customCycle = stringField(args, 'customCycle', { max: 80 });
    const startDate = stringField(args, 'startDate', { required: true, max: 10 });
    const days = intField(args, 'days', { min: 1, max: 366 });
    const endDate = stringField(args, 'endDate', { max: 10 });

    const schedule = buildSchedule({ patternId: pattern, customCycle, startDate, days, endDate });
    return checkHolidayCollisions({ countries: args.countries, schedule });
  },
};
