import { ToolInputError } from './validate.js';
import { SITE_URL } from './constants.js';

const OFF = Object.freeze({ label: 'Off', start: null, hours: 0, category: 'off' });

const SHIFT_12H = Object.freeze({
  D: Object.freeze({ label: 'Day', start: '07:00', hours: 12, category: 'day' }),
  N: Object.freeze({ label: 'Night', start: '19:00', hours: 12, category: 'night' }),
  O: OFF,
});

const SHIFT_8H = Object.freeze({
  E: Object.freeze({ label: 'Early', start: '06:00', hours: 8, category: 'day' }),
  L: Object.freeze({ label: 'Late', start: '14:00', hours: 8, category: 'day' }),
  N: Object.freeze({ label: 'Night', start: '22:00', hours: 8, category: 'night' }),
  O: OFF,
});

const SHIFT_24H = Object.freeze({
  D: Object.freeze({ label: '24-hour duty', start: '08:00', hours: 24, category: 'day' }),
  O: OFF,
});

function repeat(sequence, times) {
  const out = [];
  for (let i = 0; i < times; i += 1) out.push(...sequence);
  return Object.freeze(out);
}

const PATTERNS = [
  {
    id: 'pitman_223',
    name: 'Pitman 2-2-3 (12h)',
    description: 'Two day shifts, two night shifts, three days off, repeated. Common in 24/7 manufacturing and process plants.',
    cycleDays: 28,
    shiftTypes: SHIFT_12H,
    cycle: repeat(['D', 'D', 'N', 'N', 'O', 'O', 'O'], 4),
  },
  {
    id: 'dupont_12h',
    name: 'DuPont 12-hour rotation',
    description: 'Classic 28-day DuPont cycle: four nights, three off, three days, one off, three nights, three off, four days, seven off.',
    cycleDays: 28,
    shiftTypes: SHIFT_12H,
    cycle: Object.freeze([
      'N', 'N', 'N', 'N', 'O', 'O', 'O',
      'D', 'D', 'D', 'O',
      'N', 'N', 'N', 'O', 'O', 'O',
      'D', 'D', 'D', 'D',
      'O', 'O', 'O', 'O', 'O', 'O', 'O',
    ]),
  },
  {
    id: 'panama_223',
    name: 'Panama 2-2-3 (12h)',
    description: 'Two on, two off, three on, two off, two on, three off, with day and night halves across a 28-day cycle. Gives every other weekend off.',
    cycleDays: 28,
    shiftTypes: SHIFT_12H,
    cycle: Object.freeze([
      'D', 'D', 'O', 'O', 'D', 'D', 'D', 'O', 'O', 'D', 'D', 'O', 'O', 'O',
      'N', 'N', 'O', 'O', 'N', 'N', 'N', 'O', 'O', 'N', 'N', 'O', 'O', 'O',
    ]),
  },
  {
    id: 'nurse_3x12',
    name: 'Nurse 3x12 (14-day)',
    description: 'Three 12-hour day shifts, four days off, three 12-hour night shifts, four days off. A frequent hospital ward template.',
    cycleDays: 14,
    shiftTypes: SHIFT_12H,
    cycle: Object.freeze([
      'D', 'D', 'D', 'O', 'O', 'O', 'O',
      'N', 'N', 'N', 'O', 'O', 'O', 'O',
    ]),
  },
  {
    id: 'firefighter_24_48',
    name: 'Firefighter 24/48',
    description: 'One 24-hour duty followed by 48 hours off. A three-day cycle used by many fire and emergency services.',
    cycleDays: 3,
    shiftTypes: SHIFT_24H,
    cycle: Object.freeze(['D', 'O', 'O']),
  },
  {
    id: 'four_on_four_off',
    name: '4 on / 4 off (12h)',
    description: 'Two day shifts, two night shifts, four days off. Popular in logistics, security, and continuous operations.',
    cycleDays: 8,
    shiftTypes: SHIFT_12H,
    cycle: Object.freeze(['D', 'D', 'N', 'N', 'O', 'O', 'O', 'O']),
  },
  {
    id: 'continental_8h',
    name: 'Continental 8-hour',
    description: 'Two early, two late, two night, two off, repeated three times over 24 days. An eight-hour continuous-coverage template.',
    cycleDays: 24,
    shiftTypes: SHIFT_8H,
    cycle: repeat(['E', 'E', 'L', 'L', 'N', 'N', 'O', 'O'], 3),
  },
  {
    id: 'hospital_day_night_off',
    name: 'Hospital day-night-off (12h)',
    description: 'Two day shifts, two night shifts, two days off. A compact six-day rotation used in some ward-based units.',
    cycleDays: 6,
    shiftTypes: SHIFT_12H,
    cycle: Object.freeze(['D', 'D', 'N', 'N', 'O', 'O']),
  },
  {
    id: 'four_shift_three_crew',
    name: 'Four-shift three-crew (8h)',
    description: 'Four teams cover three eight-hour posts per day: two early, two late, two night, two off. A 42-hour average week.',
    cycleDays: 8,
    shiftTypes: SHIFT_8H,
    cycle: Object.freeze(['E', 'E', 'L', 'L', 'N', 'N', 'O', 'O']),
  },
  {
    id: 'five_shift_three_crew',
    name: 'Five-shift three-crew (8h)',
    description: 'Five teams cover three eight-hour posts per day with a longer rest block: six shifts then four days off in a ten-day cycle.',
    cycleDays: 10,
    shiftTypes: SHIFT_8H,
    cycle: Object.freeze(['E', 'E', 'L', 'L', 'N', 'N', 'O', 'O', 'O', 'O']),
  },
  {
    id: 'two_on_two_off_12h',
    name: '2 on / 2 off (12h)',
    description: 'Two 12-hour day shifts followed by two days off. Simple, predictable, and easy to rotate between teams.',
    cycleDays: 4,
    shiftTypes: SHIFT_12H,
    cycle: Object.freeze(['D', 'D', 'O', 'O']),
  },
  {
    id: 'seven_on_seven_off',
    name: '7 on / 7 off (12h)',
    description: 'Seven 12-hour day shifts followed by seven days off. Common in offshore, remote-site, and camp-based work.',
    cycleDays: 14,
    shiftTypes: SHIFT_12H,
    cycle: Object.freeze([
      'D', 'D', 'D', 'D', 'D', 'D', 'D',
      'O', 'O', 'O', 'O', 'O', 'O', 'O',
    ]),
  },
  {
    id: 'custom',
    name: 'Custom cycle',
    description: 'Bring your own cycle with the customCycle string. Use D for a 12-hour day shift, N for a 12-hour night shift, and O for a day off, for example "DDNNOOO".',
    cycleDays: 0,
    shiftTypes: SHIFT_12H,
    cycle: Object.freeze([]),
  },
];

const PATTERN_MAP = new Map(PATTERNS.map((pattern) => [pattern.id, pattern]));

export function parseCustomCycle(input) {
  if (typeof input !== 'string') {
    throw new ToolInputError('customCycle must be a string such as "DDNNOOO".');
  }
  const cleaned = input.toUpperCase().replace(/[\s,;|/-]/g, '');
  if (cleaned.length < 1 || cleaned.length > 56) {
    throw new ToolInputError('customCycle must contain between 1 and 56 shift codes.');
  }
  const codes = Array.from(cleaned);
  for (const code of codes) {
    if (!['D', 'N', 'O'].includes(code)) {
      throw new ToolInputError(`Unknown shift code "${code}" in customCycle. Use D, N, or O.`);
    }
  }
  return codes;
}

function patternStats(pattern) {
  const counts = { day: 0, night: 0, off: 0 };
  let hours = 0;
  for (const code of pattern.cycle) {
    const type = pattern.shiftTypes[code];
    if (!type) continue;
    counts[type.category] += 1;
    hours += type.hours;
  }
  return {
    dayShifts: counts.day,
    nightShifts: counts.night,
    offDays: counts.off,
    scheduledHoursPerCycle: hours,
    averageHoursPerWeek: pattern.cycleDays > 0
      ? Math.round(((hours / pattern.cycleDays) * 7) * 100) / 100
      : null,
  };
}

function expandPattern(pattern) {
  return {
    id: pattern.id,
    name: pattern.name,
    description: pattern.description,
    cycleDays: pattern.cycleDays,
    shiftTypes: pattern.shiftTypes,
    cycle: pattern.cycle,
    ...patternStats(pattern),
    webLink: SITE_URL,
  };
}

export function listPatterns() {
  return PATTERNS.map(expandPattern);
}

export function getPattern(patternId, customCycle) {
  if (typeof patternId !== 'string' || patternId.length === 0) {
    throw new ToolInputError('pattern is required. Call list_shift_patterns to see supported ids.');
  }
  const pattern = PATTERN_MAP.get(patternId);
  if (!pattern) {
    throw new ToolInputError(
      `Unknown pattern "${patternId}". Supported: ${PATTERNS.map((item) => item.id).join(', ')}.`,
    );
  }
  if (pattern.id !== 'custom') {
    return { ...pattern, cycle: Array.from(pattern.cycle) };
  }
  if (customCycle === undefined || customCycle === null) {
    throw new ToolInputError('pattern "custom" requires a customCycle string such as "DDNNOOO".');
  }
  const cycle = parseCustomCycle(customCycle);
  return {
    ...pattern,
    cycleDays: cycle.length,
    cycle,
    id: 'custom',
    name: `Custom cycle (${cycle.join('')})`,
  };
}

export function describePattern(pattern) {
  return {
    id: pattern.id,
    name: pattern.name,
    cycleDays: pattern.cycleDays,
    ...patternStats(pattern),
  };
}

export const PATTERN_IDS = Object.freeze(PATTERNS.map((pattern) => pattern.id));
