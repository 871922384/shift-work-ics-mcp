import { buildShiftSwapSummary } from '../lib/swap.js';
import { asObject, stringField } from '../lib/validate.js';

export default {
  name: 'build_shift_swap_summary',
  title: 'Build a zero-PHI shift-swap summary',
  description:
    'Formats a clean shift-swap or trade request in Markdown and plain text, with the hours each worker gives and receives, the net balance on both sides, a warning when the trade is uneven, and a manager-approval checklist. Only synthetic ids, dates, shift labels, and hours are accepted; the tool never changes a roster. No clinical, contact, or other personal records are included.',
  inputSchema: {
    type: 'object',
    properties: {
      requester: {
        type: 'object',
        description: 'The worker asking for the swap.',
        properties: {
          id: { type: 'string', description: 'Synthetic id matching [A-Za-z0-9_-].' },
          date: { type: 'string', description: 'Shift date in YYYY-MM-DD format.' },
          label: { type: 'string', description: 'Shift label, for example "Day" or "Night".' },
          hours: { type: 'number', minimum: 0.5, maximum: 24, description: 'Scheduled shift hours.' },
        },
        required: ['id', 'date', 'label', 'hours'],
        additionalProperties: false,
      },
      partner: {
        type: 'object',
        description: 'The worker trading with the requester.',
        properties: {
          id: { type: 'string', description: 'Synthetic id matching [A-Za-z0-9_-].' },
          date: { type: 'string', description: 'Shift date in YYYY-MM-DD format.' },
          label: { type: 'string', description: 'Shift label, for example "Day" or "Night".' },
          hours: { type: 'number', minimum: 0.5, maximum: 24, description: 'Scheduled shift hours.' },
        },
        required: ['id', 'date', 'label', 'hours'],
        additionalProperties: false,
      },
      note: {
        type: 'string',
        description: 'Optional short note, no personal or clinical details. Maximum 280 characters.',
      },
    },
    required: ['requester', 'partner'],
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
    const note = stringField(args, 'note', { max: 280 });
    return buildShiftSwapSummary({ requester: args.requester, partner: args.partner, note });
  },
};
