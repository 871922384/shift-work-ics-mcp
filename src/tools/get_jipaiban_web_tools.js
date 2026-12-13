import { getWebTools } from '../lib/links.js';

export default {
  name: 'get_jipaiban_web_tools',
  title: 'Get JiPaiBan live browser tools',
  description:
    'Returns canonical links to the free JiPaiBan browser tools on jipaiban.junshian.cn: Shift Cycle Generator, Printable Shift Calendar, Night-Shift Sleep Planner, Annual Leave Lottery, Fair Duty Draw, and Annual Party Lucky Draw. Links are provided for both the English tools hub (/en/tools/) and the Chinese tools hub (/tools/). No account is required.',
  inputSchema: {
    type: 'object',
    properties: {},
    additionalProperties: false,
  },
  annotations: {
    readOnlyHint: true,
    destructiveHint: false,
    idempotentHint: true,
    openWorldHint: true,
  },
  handler: async () => getWebTools(),
};
