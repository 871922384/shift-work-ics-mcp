import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runDutyDraw, seededShuffle, verifyDutyDraw } from '../src/lib/draw.js';

const BASE = {
  seed: 'team-2026',
  participants: ['A1', 'B2', 'C3', 'D4', 'E5'],
  slots: ['2026-12-24', '2026-12-31'],
};

describe('verifiable fair duty draw', () => {
  it('reproduces a fixed seeded result exactly', () => {
    const result = runDutyDraw(BASE);
    assert.deepEqual(result.assignments, [
      { slot: '2026-12-24', assignees: ['A1'] },
      { slot: '2026-12-31', assignees: ['E5'] },
    ]);
    assert.deepEqual(result.unusedParticipants, ['B2', 'C3', 'D4']);
    assert.equal(result.auditHash, 'sha256:c59f9a72abf02987c886af4030f94b67871b0f4c5f37c36ada464cfaa16a1e04');
  });

  it('produces identical output for identical inputs', () => {
    assert.deepEqual(runDutyDraw(BASE), runDutyDraw(BASE));
  });

  it('changes the order when the seed changes', () => {
    const other = runDutyDraw({ ...BASE, seed: 'team-2027' });
    assert.notDeepEqual(other.assignments, runDutyDraw(BASE).assignments);
  });

  it('verifies a genuine audit hash', () => {
    const result = runDutyDraw(BASE);
    const verification = verifyDutyDraw(result);
    assert.equal(verification.valid, true);
    assert.equal(verification.expectedHash, result.auditHash);
  });

  it('detects a tampered assignment', () => {
    const result = runDutyDraw(BASE);
    const tampered = {
      ...result,
      assignments: [{ slot: '2026-12-24', assignees: ['C3'] }, result.assignments[1]],
    };
    assert.equal(verifyDutyDraw(tampered).valid, false);
  });

  it('supports multiple duties per slot without repeating a person', () => {
    const result = runDutyDraw({ ...BASE, slots: ['NYE', 'NYD'], dutiesPerSlot: 2 });
    assert.equal(result.assignments.length, 2);
    const everyone = result.assignments.flatMap((assignment) => assignment.assignees);
    assert.equal(everyone.length, 4);
    assert.equal(new Set(everyone).size, 4);
  });

  it('returns a full permutation when slots cover every participant', () => {
    const participants = Array.from({ length: 20 }, (_, index) => `P${index + 1}`);
    const result = runDutyDraw({ seed: 'perm', participants, slots: participants.map((id) => `slot-${id}`) });
    const assigned = result.assignments.flatMap((assignment) => assignment.assignees);
    assert.deepEqual([...assigned].sort(), [...participants].sort());
    assert.deepEqual(result.unusedParticipants, []);
  });

  it('shuffles without adding or dropping items', () => {
    const input = ['A1', 'B2', 'C3', 'D4', 'E5', 'F6'];
    const output = seededShuffle(input, 'seed');
    assert.equal(output.length, input.length);
    assert.deepEqual([...output].sort(), [...input].sort());
    assert.deepEqual(input, ['A1', 'B2', 'C3', 'D4', 'E5', 'F6']);
  });

  it('rejects duplicate or personal-name participants', () => {
    assert.throws(() => runDutyDraw({ ...BASE, participants: ['A1', 'A1'] }), /Duplicate participant/);
    assert.throws(() => runDutyDraw({ ...BASE, participants: ['A1', 'Jane Doe'] }), /synthetic id/);
  });

  it('rejects duplicate slots and impossible capacity', () => {
    assert.throws(() => runDutyDraw({ ...BASE, slots: ['X', 'X'] }), /Duplicate slot/);
    assert.throws(
      () => runDutyDraw({ ...BASE, participants: ['A1', 'B2'], slots: ['X', 'Y', 'Z'] }),
      /Not enough participants/,
    );
  });

  it('rejects empty seeds and invalid duty counts', () => {
    assert.throws(() => runDutyDraw({ ...BASE, seed: '  ' }), /seed/);
    assert.throws(() => runDutyDraw({ ...BASE, dutiesPerSlot: 0 }), /dutiesPerSlot/);
  });
});
