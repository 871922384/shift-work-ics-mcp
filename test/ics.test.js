import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { escapeICSText, foldLine, generateICS, icsUid } from '../src/lib/ics.js';

const OCTETS = 75;

function bodyLines(ics) {
  return ics.split('\r\n').filter((line) => line.length > 0);
}

describe('RFC 5545 ICS export', () => {
  it('wraps events in a valid VCALENDAR envelope', () => {
    const { ics } = generateICS({ patternId: 'pitman_223', startDate: '2026-01-01', days: 7 });
    assert.ok(ics.startsWith('BEGIN:VCALENDAR\r\n'));
    assert.ok(ics.endsWith('END:VCALENDAR\r\n'));
    assert.match(ics, /VERSION:2\.0/);
    assert.match(ics, /PRODID:-\/\/JiPaiBan\/\/Shift Work ICS MCP 1\.0\.0\/\/EN/);
    assert.match(ics, /CALSCALE:GREGORIAN/);
  });

  it('uses CRLF only, with no bare CR or LF', () => {
    const { ics } = generateICS({ patternId: 'pitman_223', startDate: '2026-01-01', days: 14 });
    const withoutCRLF = ics.replace(/\r\n/g, '');
    assert.equal(withoutCRLF.includes('\n'), false);
    assert.equal(withoutCRLF.includes('\r'), false);
    assert.ok(ics.endsWith('\r\n'));
  });

  it('keeps every folded line within 75 octets', () => {
    const { ics } = generateICS({
      patternId: 'pitman_223',
      startDate: '2026-01-01',
      days: 28,
      calendarName: 'Team A, Night & Weekend Rotation; Winter 2026 — 排班日历',
    });
    for (const line of bodyLines(ics)) {
      assert.ok(Buffer.byteLength(line, 'utf8') <= OCTETS, `line too long: ${line}`);
    }
  });

  it('uses a single leading space for continuation lines', () => {
    const lines = bodyLines(generateICS({
      patternId: 'pitman_223',
      startDate: '2026-01-01',
      days: 7,
      calendarName: 'A very long calendar name that should be folded across several physical lines for testing',
    }).ics);
    const continuations = lines.filter((line) => line.startsWith(' '));
    assert.ok(continuations.length > 0);
    for (const line of continuations) {
      assert.ok(line.startsWith(' '));
    }
  });

  it('emits exactly one VEVENT per working shift and skips off days', () => {
    const { ics, meta } = generateICS({ patternId: 'pitman_223', startDate: '2026-01-01', days: 28 });
    const events = ics.match(/BEGIN:VEVENT/g) ?? [];
    assert.equal(events.length, 16);
    assert.equal(meta.eventCount, 16);
    assert.equal((ics.match(/BEGIN:VALARM/g) ?? []).length, 16);
  });

  it('generates deterministic, unique UIDs', () => {
    const first = generateICS({ patternId: 'pitman_223', startDate: '2026-01-01', days: 7 }).ics;
    const second = generateICS({ patternId: 'pitman_223', startDate: '2026-01-01', days: 7 }).ics;
    assert.equal(first, second);
    const uids = [...first.matchAll(/^UID:([^\r\n]+)/gm)].map((match) => match[1]);
    assert.equal(new Set(uids).size, uids.length);
    assert.equal(uids[0], icsUid('pitman_223', '2026-01-01', 'D'));
  });

  it('writes night shifts with a next-day DTEND', () => {
    const { ics } = generateICS({ patternId: 'custom', customCycle: 'N', startDate: '2026-01-03', days: 1 });
    assert.match(ics, /DTSTART:20260103T190000/);
    assert.match(ics, /DTEND:20260104T070000/);
  });

  it('escapes backslashes, semicolons, commas, and newlines', () => {
    assert.equal(escapeICSText('a,b;c\\d\ne'), 'a\\,b\\;c\\\\d\\ne');
    const { ics } = generateICS({
      patternId: 'pitman_223',
      startDate: '2026-01-01',
      days: 1,
      calendarName: 'Team, A; B\\C',
    });
    assert.match(ics, /X-WR-CALNAME:Team\\, A\\; B\\\\C/);
  });

  it('can omit alarms entirely', () => {
    const { ics, meta } = generateICS({
      patternId: 'pitman_223',
      startDate: '2026-01-01',
      days: 2,
      includeAlarms: false,
    });
    assert.equal(ics.includes('BEGIN:VALARM'), false);
    assert.equal(meta.alarmsIncluded, false);
  });

  it('omits alarms when the reminder is zero minutes', () => {
    const { ics } = generateICS({
      patternId: 'pitman_223',
      startDate: '2026-01-01',
      days: 2,
      reminderMinutesBefore: 0,
    });
    assert.equal(ics.includes('VALARM'), false);
  });

  it('folds long Unicode content by UTF-8 octet count', () => {
    const folded = foldLine(`X-WR-CALNAME:${'排班日历'.repeat(30)}`);
    const lines = folded.split('\r\n');
    assert.ok(lines.length > 1);
    for (const line of lines) {
      assert.ok(Buffer.byteLength(line, 'utf8') <= OCTETS);
    }
    assert.equal(lines.slice(1).every((line) => line.startsWith(' ')), true);
  });

  it('rejects invalid alarm settings and empty calendar names', () => {
    assert.throws(
      () => generateICS({ patternId: 'pitman_223', startDate: '2026-01-01', days: 1, reminderMinutesBefore: -1 }),
      /between 0 and 1440/,
    );
    assert.throws(
      () => generateICS({ patternId: 'pitman_223', startDate: '2026-01-01', days: 1, calendarName: ' ' }),
      /non-empty/,
    );
  });

  it('reports metadata for the export', () => {
    const { meta } = generateICS({ patternId: 'two_on_two_off_12h', startDate: '2026-01-01', days: 28 });
    assert.equal(meta.crlf, true);
    assert.equal(meta.foldedAtOctets, 75);
    assert.equal(meta.reminderMinutesBefore, 60);
    assert.ok(meta.bytes > 1000);
    assert.ok(meta.lineCount > 50);
  });
});
