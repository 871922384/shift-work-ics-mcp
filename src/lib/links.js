import { SITE_URL, TOOLS_URL_EN, TOOLS_URL_ZH } from './constants.js';

export const WEB_TOOLS = Object.freeze([
  {
    id: 'shift_cycle_generator',
    name: { en: 'Shift Cycle Generator', zh: '排班周期生成器' },
    purpose: {
      en: 'Build a repeating shift cycle and preview a full calendar grid in the browser.',
      zh: '生成循环排班并在浏览器中预览整月排班表。',
    },
  },
  {
    id: 'printable_calendar',
    name: { en: 'Printable Shift Calendar', zh: '可打印排班日历' },
    purpose: {
      en: 'Turn a shift plan into a clean printable monthly calendar.',
      zh: '把排班计划转换成清晰的可打印月历。',
    },
  },
  {
    id: 'night_shift_sleep_planner',
    name: { en: 'Night-Shift Sleep Planner', zh: '夜班睡眠规划器' },
    purpose: {
      en: 'Plan anchor sleep, naps, caffeine cutoffs, and light exposure around night shifts.',
      zh: '围绕夜班安排锚点睡眠、小睡、咖啡因截止时间与光照。',
    },
  },
  {
    id: 'annual_leave_lottery',
    name: { en: 'Annual Leave Lottery', zh: '年假抽签' },
    purpose: {
      en: 'Allocate popular leave periods across a team with capacity limits and ranked choices.',
      zh: '在容量限制与排序志愿下为团队分配热门假期。',
    },
  },
  {
    id: 'fair_duty_draw',
    name: { en: 'Fair Duty Draw', zh: '公平值班抽签' },
    purpose: {
      en: 'Run a seeded, publicly verifiable draw for holiday or weekend duty.',
      zh: '用公开种子进行可复核的节假日或周末值班抽签。',
    },
  },
  {
    id: 'annual_party_lucky_draw',
    name: { en: 'Annual Party Lucky Draw', zh: '年会抽奖' },
    purpose: {
      en: 'Draw lucky winners for an annual party with transparent, repeatable results.',
      zh: '为年会抽取幸运奖，结果透明且可复现。',
    },
  },
]);

export function getWebTools() {
  return {
    site: SITE_URL,
    locales: [
      { locale: 'en', name: 'English', toolsHub: TOOLS_URL_EN },
      { locale: 'zh', name: '中文', toolsHub: TOOLS_URL_ZH },
    ],
    tools: WEB_TOOLS.map((tool) => ({
      id: tool.id,
      name: tool.name,
      purpose: tool.purpose,
      links: { en: TOOLS_URL_EN, zh: TOOLS_URL_ZH },
    })),
    note: 'All listed browser tools are free and require no account. Links point to the locale tools hub where the live tool is listed.',
    accountRequired: false,
  };
}
