import { createHash } from 'node:crypto';
import { PRIVACY_NOTE } from './constants.js';
import { parseISODate } from './dates.js';
import { ToolInputError } from './validate.js';

const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

function normalizeShift(input, label) {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new ToolInputError(`${label} must be an object with id, date, label, and hours.`);
  }
  if (typeof input.id !== 'string' || !ID_PATTERN.test(input.id)) {
    throw new ToolInputError(`${label}.id must be a synthetic identifier matching ${ID_PATTERN}.`);
  }
  parseISODate(input.date);
  if (typeof input.label !== 'string' || input.label.trim().length < 1 || input.label.trim().length > 60) {
    throw new ToolInputError(`${label}.label must be a string between 1 and 60 characters.`);
  }
  if (typeof input.hours !== 'number' || !Number.isFinite(input.hours) || input.hours <= 0 || input.hours > 24) {
    throw new ToolInputError(`${label}.hours must be greater than 0 and at most 24.`);
  }
  return {
    id: input.id,
    date: input.date,
    label: input.label.trim(),
    hours: input.hours,
  };
}

function cleanNote(note) {
  if (note === undefined || note === null) return '';
  if (typeof note !== 'string') throw new ToolInputError('note must be a string.');
  const cleaned = note.replace(/[\u0000-\u001F\u007F]/g, ' ').replace(/\s+/g, ' ').trim();
  if (cleaned.length > 280) throw new ToolInputError('note must be at most 280 characters.');
  return cleaned;
}

function formatHours(value) {
  return `${Math.round(value * 100) / 100}h`;
}

export function buildShiftSwapSummary({ requester, partner, note }) {
  const request = normalizeShift(requester, 'requester');
  const target = normalizeShift(partner, 'partner');
  if (request.id === target.id) {
    throw new ToolInputError('requester and partner must have different synthetic ids.');
  }
  const safeNote = cleanNote(note);

  const requesterNet = target.hours - request.hours;
  const partnerNet = request.hours - target.hours;
  const balanced = requesterNet === 0;
  const warnings = [];
  if (request.date === target.date) {
    warnings.push('Both shifts fall on the same date; confirm this is a genuine trade, not a duplicate entry.');
  }
  if (Math.abs(requesterNet) >= 4) {
    warnings.push(`Hour imbalance is ${formatHours(Math.abs(requesterNet))}; confirm both workers and the manager agree.`);
  }

  const requestId = `swap-${createHash('sha256')
    .update(`${request.id}|${request.date}|${target.id}|${target.date}|${request.hours}|${target.hours}`)
    .digest('hex')
    .slice(0, 12)}`;

  const markdown = [
    `# Shift swap request ${requestId}`,
    '',
    '| Field | Requester gives | Partner gives |',
    '| --- | --- | --- |',
    `| Staff (synthetic id) | ${request.id} | ${target.id} |`,
    `| Date | ${request.date} | ${target.date} |`,
    `| Shift | ${request.label} | ${target.label} |`,
    `| Scheduled hours | ${formatHours(request.hours)} | ${formatHours(target.hours)} |`,
    '',
    `**Requester net:** ${requesterNet >= 0 ? '+' : ''}${formatHours(requesterNet)}`,
    `**Partner net:** ${partnerNet >= 0 ? '+' : ''}${formatHours(partnerNet)}`,
    `**Balance:** ${balanced ? 'balanced' : 'uneven - manager review needed'}`,
    '',
    '## Checklist',
    '- [ ] Both workers confirm the trade in writing',
    '- [ ] Manager checks rest intervals and local rules',
    '- [ ] Roster and calendar are updated by the manager',
    safeNote ? `- [ ] Note acknowledged: ${safeNote}` : '- [ ] No free-text note attached',
    '',
    '_No clinical, contact, or other personal records are included in this summary._',
  ].join('\n');

  const text = [
    `Shift swap request ${requestId}`,
    `Requester ${request.id}: gives ${request.label} on ${request.date} (${formatHours(request.hours)}), receives ${target.label} on ${target.date} (${formatHours(target.hours)}).`,
    `Partner ${target.id}: gives ${target.label} on ${target.date} (${formatHours(target.hours)}), receives ${request.label} on ${request.date} (${formatHours(request.hours)}).`,
    `Requester net: ${requesterNet >= 0 ? '+' : ''}${formatHours(requesterNet)}. Partner net: ${partnerNet >= 0 ? '+' : ''}${formatHours(partnerNet)}.`,
    `Status: ${balanced ? 'balanced' : 'uneven; manager review required'}.`,
    safeNote ? `Note: ${safeNote}` : 'Note: none.',
    'Approval: both workers and the manager must approve; this tool does not change any roster.',
  ].join('\n');

  return {
    requestId,
    requester: { ...request, givesHours: request.hours, receivesHours: target.hours },
    partner: { ...target, givesHours: target.hours, receivesHours: request.hours },
    balance: {
      requesterNet,
      partnerNet,
      balanced,
      status: balanced ? 'balanced' : 'uneven',
    },
    warnings,
    markdown,
    text,
    approvalRequired: true,
    rosterChanged: false,
    privacy: PRIVACY_NOTE,
  };
}
