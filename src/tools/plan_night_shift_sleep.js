import { planNightShiftSleep } from '../lib/sleep.js';
import { asObject, intField, numberField, stringField } from '../lib/validate.js';

export default {
  name: 'plan_night_shift_sleep',
  title: 'Plan sleep around a night-shift block',
  description:
    'Builds an educational sleep plan for 1-14 consecutive night shifts: a consistent 4-hour anchor sleep block after the commute home, a short pre-shift nap, a caffeine cutoff, bright-light and dim-light windows, and sunglasses-on-the-commute guidance. Based on public CDC/NIOSH sleep and fatigue education; this is not medical advice and does not assess or treat any health condition.',
  inputSchema: {
    type: 'object',
    properties: {
      startDate: { type: 'string', description: 'Date of the first night shift in YYYY-MM-DD format.' },
      nights: { type: 'integer', minimum: 1, maximum: 14, description: 'Number of consecutive night shifts. Default 3.' },
      shiftStart: { type: 'string', description: 'Shift start time in HH:MM 24-hour format. Default "19:00".' },
      shiftHours: { type: 'number', minimum: 8, maximum: 24, description: 'Shift length in hours. Default 12.' },
      commuteMinutes: {
        type: 'integer',
        minimum: 0,
        maximum: 180,
        description: 'One-way commute time in minutes, used to place the sleep window. Default 30.',
      },
      napMinutes: {
        type: 'integer',
        minimum: 10,
        maximum: 45,
        description: 'Length of the pre-shift nap in minutes. Default 25.',
      },
    },
    required: ['startDate'],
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
    const startDate = stringField(args, 'startDate', { required: true, max: 10 });
    const nights = intField(args, 'nights', { min: 1, max: 14, fallback: 3 });
    const shiftStart = stringField(args, 'shiftStart', { max: 5 }) || '19:00';
    const shiftHours = numberField(args, 'shiftHours', { min: 8, max: 24, fallback: 12 });
    const commuteMinutes = intField(args, 'commuteMinutes', { min: 0, max: 180, fallback: 30 });
    const napMinutes = intField(args, 'napMinutes', { min: 10, max: 45, fallback: 25 });

    return planNightShiftSleep({
      startDate,
      nights,
      shiftStart,
      shiftHours,
      commuteMinutes,
      napMinutes,
    });
  },
};
