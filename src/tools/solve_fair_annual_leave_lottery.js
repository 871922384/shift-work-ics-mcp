import { solveLeaveLottery } from '../lib/lottery.js';
import { asObject, arrayField, intField } from '../lib/validate.js';

export default {
  name: 'solve_fair_annual_leave_lottery',
  title: 'Fair annual-leave allocation (max-flow)',
  description:
    'Allocates annual-leave periods across staff with per-period capacity and ranked preferences. Uses an exact Dinic max-flow formulation: every assignment is an integer flow, lower-ranked choices are added after higher-ranked ones, and the solver terminates only when no augmenting path remains, so no seat is blocked by a wait cycle. Returns assignments, unassigned staff with reasons, capacity usage, and a zero-deadlock proof. Uses synthetic staff ids only.',
  inputSchema: {
    type: 'object',
    properties: {
      staff: {
        type: 'array',
        minItems: 1,
        maxItems: 500,
        description: 'Staff entries with a synthetic id and ranked period preferences.',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'Synthetic id matching [A-Za-z0-9_-], no personal names.' },
            preferences: {
              type: 'array',
              items: { type: 'string' },
              maxItems: 50,
              description: 'Period ids in preference order, most wanted first.',
            },
            maxAssignments: {
              type: 'integer',
              minimum: 1,
              maximum: 10,
              description: 'Optional per-staff cap on the number of periods assigned.',
            },
          },
          required: ['id', 'preferences'],
          additionalProperties: false,
        },
      },
      periods: {
        type: 'array',
        minItems: 1,
        maxItems: 200,
        description: 'Leave periods with capacity.',
        items: {
          type: 'object',
          properties: {
            id: { type: 'string', description: 'Period id referenced by staff preferences.' },
            capacity: { type: 'integer', minimum: 1, maximum: 10000, description: 'Seats available in this period.' },
          },
          required: ['id', 'capacity'],
          additionalProperties: false,
        },
      },
      maxAssignmentsPerStaff: {
        type: 'integer',
        minimum: 1,
        maximum: 10,
        description: 'Default cap on periods per staff. Default 1.',
      },
    },
    required: ['staff', 'periods'],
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
    const staff = arrayField(args, 'staff', { required: true, min: 1, max: 500 });
    const periods = arrayField(args, 'periods', { required: true, min: 1, max: 200 });
    const maxAssignmentsPerStaff = intField(args, 'maxAssignmentsPerStaff', {
      min: 1,
      max: 10,
      fallback: 1,
    });
    return solveLeaveLottery({ staff, periods, maxAssignmentsPerStaff });
  },
};
