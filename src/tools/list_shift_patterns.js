import { listPatterns } from '../lib/patterns.js';
import { SITE_URL } from '../lib/constants.js';

export default {
  name: 'list_shift_patterns',
  title: 'List global shift-work patterns',
  description:
    'Returns 13 built-in shift patterns used worldwide (Pitman 2-2-3, DuPont 12h, Panama 2-2-3, nurse 3x12, firefighter 24/48, 4-on/4-off, continental 8h, hospital day-night-off, four/five-shift three-crew, 2-on/2-off, 7-on/7-off, and a custom cycle). Each entry includes cycle length, shift codes, shift hours, day/night/off counts, average weekly hours, and a link to the free JiPaiBan web tools.',
  inputSchema: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: false,
  },
  handler: async () => {
    const patterns = listPatterns();
    return {
      count: patterns.length,
      patterns,
      customCycleFormat: {
        legend: 'D = 12-hour day shift, N = 12-hour night shift, O = off day',
        example: 'DDNNOOO',
        maxCodes: 56,
      },
      webLink: SITE_URL,
    };
  },
};
