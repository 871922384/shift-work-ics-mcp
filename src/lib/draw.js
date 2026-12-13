import { createHash, createHmac } from 'node:crypto';
import { ToolInputError } from './validate.js';
import { PRIVACY_NOTE } from './constants.js';

const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;
const UINT32_RANGE = 0x1_0000_0000;

function createRandomStream(seed) {
  let counter = 0;
  const buffer = [];
  return {
    nextUint32() {
      if (buffer.length === 0) {
        const digest = createHmac('sha256', 'jipaiban-duty-draw-v1')
          .update(`${seed}|block:${counter}`)
          .digest();
        counter += 1;
        for (let offset = 0; offset + 3 < digest.length; offset += 4) {
          buffer.push(digest.readUInt32BE(offset));
        }
      }
      return buffer.shift();
    },
  };
}

function randomBelow(stream, bound) {
  if (!Number.isInteger(bound) || bound < 1) {
    throw new Error('Bound must be a positive integer.');
  }
  const limit = UINT32_RANGE - (UINT32_RANGE % bound);
  let value = stream.nextUint32();
  while (value >= limit) {
    value = stream.nextUint32();
  }
  return value % bound;
}

export function seededShuffle(items, seed) {
  const copy = items.slice();
  const stream = createRandomStream(seed);
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = randomBelow(stream, index + 1);
    const temporary = copy[index];
    copy[index] = copy[swapIndex];
    copy[swapIndex] = temporary;
  }
  return copy;
}

function canonicalPayload({ seed, participants, slots, dutiesPerSlot, assignments }) {
  return JSON.stringify({
    format: 'jipaiban-duty-draw-v1',
    seed,
    participants,
    slots,
    dutiesPerSlot,
    assignments,
  });
}

export function verifyDutyDraw(result) {
  if (!result || typeof result !== 'object') {
    throw new ToolInputError('Result object is required for verification.');
  }
  const payload = canonicalPayload({
    seed: result.seed,
    participants: result.participants,
    slots: result.slots,
    dutiesPerSlot: result.dutiesPerSlot,
    assignments: result.assignments,
  });
  const hash = `sha256:${createHash('sha256').update(payload).digest('hex')}`;
  return {
    valid: hash === result.auditHash,
    expectedHash: hash,
    providedHash: result.auditHash ?? null,
  };
}

export function runDutyDraw({ seed, participants, slots, dutiesPerSlot = 1 }) {
  if (typeof seed !== 'string' || seed.trim().length < 1 || seed.trim().length > 256) {
    throw new ToolInputError('seed must be a non-empty string of at most 256 characters.');
  }
  const normalizedSeed = seed.trim();

  if (!Array.isArray(participants) || participants.length < 2 || participants.length > 500) {
    throw new ToolInputError('participants must be an array with 2 to 500 synthetic ids.');
  }
  const seenParticipants = new Set();
  const normalizedParticipants = participants.map((participant, index) => {
    if (typeof participant !== 'string' || !ID_PATTERN.test(participant)) {
      throw new ToolInputError(
        `participants[${index}] must be a synthetic id matching ${ID_PATTERN}. Do not use personal names.`,
      );
    }
    if (seenParticipants.has(participant)) {
      throw new ToolInputError(`Duplicate participant "${participant}".`);
    }
    seenParticipants.add(participant);
    return participant;
  });

  if (!Array.isArray(slots) || slots.length < 1 || slots.length > 60) {
    throw new ToolInputError('slots must be an array with 1 to 60 duty slots.');
  }
  const seenSlots = new Set();
  const normalizedSlots = slots.map((slot, index) => {
    if (typeof slot !== 'string' || slot.trim().length < 1 || slot.trim().length > 80) {
      throw new ToolInputError(`slots[${index}] must be a non-empty string of at most 80 characters.`);
    }
    const value = slot.trim();
    if (seenSlots.has(value)) throw new ToolInputError(`Duplicate slot "${value}".`);
    seenSlots.add(value);
    return value;
  });

  if (!Number.isInteger(dutiesPerSlot) || dutiesPerSlot < 1 || dutiesPerSlot > 10) {
    throw new ToolInputError('dutiesPerSlot must be an integer between 1 and 10.');
  }
  if (normalizedSlots.length * dutiesPerSlot > normalizedParticipants.length) {
    throw new ToolInputError('Not enough participants for the requested slots and dutiesPerSlot.');
  }

  const shuffled = seededShuffle(normalizedParticipants, normalizedSeed);
  const assignments = normalizedSlots.map((slot, index) => ({
    slot,
    assignees: shuffled.slice(index * dutiesPerSlot, (index + 1) * dutiesPerSlot),
  }));

  const payload = canonicalPayload({
    seed: normalizedSeed,
    participants: normalizedParticipants,
    slots: normalizedSlots,
    dutiesPerSlot,
    assignments,
  });
  const auditHash = `sha256:${createHash('sha256').update(payload).digest('hex')}`;

  return {
    seed: normalizedSeed,
    participants: normalizedParticipants,
    slots: normalizedSlots,
    dutiesPerSlot,
    assignments,
    unusedParticipants: shuffled.slice(normalizedSlots.length * dutiesPerSlot),
    auditHash,
    algorithm: {
      randomSource: 'HMAC-SHA256 counter mode keyed by the public seed',
      shuffle: 'Fisher-Yates with unbiased rejection sampling',
      auditHash: 'SHA-256 over the canonical JSON payload',
      canonicalFields: ['format', 'seed', 'participants', 'slots', 'dutiesPerSlot', 'assignments'],
    },
    verification: {
      reproduce: 'Run the same seed, participants, slots, and dutiesPerSlot through run_verifiable_fair_duty_draw and compare auditHash.',
      anyMemberCanVerify: true,
    },
    privacy: PRIVACY_NOTE,
  };
}
