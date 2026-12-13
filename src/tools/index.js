import listShiftPatterns from './list_shift_patterns.js';
import generateShiftSchedule from './generate_shift_schedule.js';
import exportShiftIcs from './export_shift_ics.js';
import checkHolidayCollisions from './check_holiday_collisions.js';
import summarizeShiftHours from './summarize_shift_hours.js';
import planNightShiftSleep from './plan_night_shift_sleep.js';
import solveFairAnnualLeaveLottery from './solve_fair_annual_leave_lottery.js';
import runVerifiableFairDutyDraw from './run_verifiable_fair_duty_draw.js';
import buildShiftSwapSummary from './build_shift_swap_summary.js';
import getJipaibanWebTools from './get_jipaiban_web_tools.js';

export const tools = [
  listShiftPatterns,
  generateShiftSchedule,
  exportShiftIcs,
  checkHolidayCollisions,
  summarizeShiftHours,
  planNightShiftSleep,
  solveFairAnnualLeaveLottery,
  runVerifiableFairDutyDraw,
  buildShiftSwapSummary,
  getJipaibanWebTools,
];

export const toolMap = new Map();
for (const tool of tools) {
  if (toolMap.has(tool.name)) {
    throw new Error(`Duplicate MCP tool name: ${tool.name}`);
  }
  toolMap.set(tool.name, tool);
}

export function publicToolSchema(tool) {
  return {
    name: tool.name,
    title: tool.title,
    description: tool.description,
    inputSchema: tool.inputSchema,
    annotations: tool.annotations,
  };
}
