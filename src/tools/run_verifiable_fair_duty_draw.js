import { runDutyDraw } from '../lib/draw.js';
import { asObject, arrayField, intField, stringField } from '../lib/validate.js';

export default {
  name: 'run_verifiable_fair_duty_draw',
  title: 'SHA-256 verifiable fair duty draw',
  description:
    'Runs a deterministic, publicly verifiable draw for holiday or weekend duty. A public seed keys an HMAC-SHA256 stream that drives an unbiased Fisher-Yates shuffle, and a SHA-256 audit hash covers the seed, participant list, slots, and result. Anyone can rerun the same inputs and compare the hash to confirm the order was not changed after the fact. Uses synthetic ids only.',
  inputSchema: {
    type: 'object',
    properties: {
      seed: {
        type: 'string',
        description: 'Public seed string, for example a date, meeting id, or published random number.',
      },
      participants: {
        type: 'array',
        minItems: 2,
        maxItems: 500,
        items: { type: 'string' },
        description: 'Synthetic participant ids, no personal names.',
      },
      slots: {
        type: 'array',
        minItems: 1,
        maxItems: 60,
        items: { type: 'string' },
        description: 'Duty slots in order, for example "2026-12-24 night" or "New Year weekend".',
      },
      dutiesPerSlot: {
        type: 'integer',
        minimum: 1,
        maximum: 10,
        description: 'People assigned to each slot. Default 1.',
      },
    },
    required: ['seed', 'participants', 'slots'],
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
    const seed = stringField(args, 'seed', { required: true, max: 256 });
    const participants = arrayField(args, 'participants', { required: true, min: 2, max: 500 });
    const slots = arrayField(args, 'slots', { required: true, min: 1, max: 60 });
    const dutiesPerSlot = intField(args, 'dutiesPerSlot', { min: 1, max: 10, fallback: 1 });
    return runDutyDraw({ seed, participants, slots, dutiesPerSlot });
  },
};
