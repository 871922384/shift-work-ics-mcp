import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { solveLeaveLottery } from '../src/lib/lottery.js';

function countByPeriod(result) {
  const counts = {};
  for (const assignment of result.assignments) {
    counts[assignment.periodId] = (counts[assignment.periodId] ?? 0) + 1;
  }
  return counts;
}

describe('fair annual-leave lottery (Dinic max-flow)', () => {
  it('assigns a sole interested staff member to their first choice', () => {
    const result = solveLeaveLottery({
      staff: [{ id: 'S1', preferences: ['P1'] }, { id: 'S2', preferences: ['P1', 'P2'] }],
      periods: [{ id: 'P1', capacity: 1 }, { id: 'P2', capacity: 1 }],
    });
    assert.equal(result.assignments.length, 2);
    assert.deepEqual(
      result.assignments.map((assignment) => [assignment.staffId, assignment.periodId]),
      [['S1', 'P1'], ['S2', 'P2']],
    );
    assert.equal(result.unassigned.length, 0);
  });

  it('never exceeds per-period capacity', () => {
    const result = solveLeaveLottery({
      staff: [
        { id: 'S1', preferences: ['P1'] },
        { id: 'S2', preferences: ['P1'] },
        { id: 'S3', preferences: ['P1'] },
      ],
      periods: [{ id: 'P1', capacity: 2 }],
    });
    assert.equal(result.assignments.length, 2);
    assert.equal(result.unassigned.length, 1);
    assert.equal(result.unassigned[0].reason, 'capacity_exhausted');
    assert.equal(result.capacityUsed[0].assigned, 2);
    assert.equal(result.capacityUsed[0].remaining, 0);
  });

  it('seats every request when capacity is sufficient and leaves no augmenting path', () => {
    const result = solveLeaveLottery({
      staff: [
        { id: 'S1', preferences: ['P1', 'P2'] },
        { id: 'S2', preferences: ['P1', 'P2'] },
        { id: 'S3', preferences: ['P2', 'P1'] },
        { id: 'S4', preferences: ['P2', 'P1'] },
      ],
      periods: [{ id: 'P1', capacity: 2 }, { id: 'P2', capacity: 2 }],
    });
    assert.equal(result.assignments.length, 4);
    assert.equal(result.proof.deadlockFree, true);
    assert.equal(result.proof.augmentingPathAfterSolve, false);
    assert.equal(result.proof.deadlockEvents, 0);
    assert.equal(result.stats.demandFillRate, 100);
  });

  it('supports multiple assignments per staff', () => {
    const result = solveLeaveLottery({
      staff: [{ id: 'S1', preferences: ['P1', 'P2'] }],
      periods: [{ id: 'P1', capacity: 1 }, { id: 'P2', capacity: 1 }],
      maxAssignmentsPerStaff: 2,
    });
    assert.equal(result.assignments.length, 2);
    assert.equal(result.partiallyAssigned.length, 0);
  });

  it('records staff with no preferences as unassigned without failing', () => {
    const result = solveLeaveLottery({
      staff: [{ id: 'S1', preferences: [] }, { id: 'S2', preferences: ['P1'] }],
      periods: [{ id: 'P1', capacity: 1 }],
    });
    assert.equal(result.assignments.length, 1);
    assert.equal(result.unassigned[0].staffId, 'S1');
    assert.equal(result.unassigned[0].reason, 'no_preferences');
    assert.equal(result.stats.totalDemand, 1);
  });

  it('produces deterministic assignments for identical input', () => {
    const input = {
      staff: [
        { id: 'A', preferences: ['P2', 'P1'] },
        { id: 'B', preferences: ['P1', 'P2'] },
        { id: 'C', preferences: ['P1'] },
      ],
      periods: [{ id: 'P1', capacity: 1 }, { id: 'P2', capacity: 2 }],
    };
    assert.equal(
      JSON.stringify(solveLeaveLottery(input)),
      JSON.stringify(solveLeaveLottery(input)),
    );
  });

  it('assigns at most min(demand, capacity) in a larger balanced case', () => {
    const staff = Array.from({ length: 20 }, (_, index) => ({
      id: `S${index + 1}`,
      preferences: ['P1', 'P2', 'P3', 'P4'],
    }));
    const periods = ['P1', 'P2', 'P3', 'P4'].map((id) => ({ id, capacity: 5 }));
    const result = solveLeaveLottery({ staff, periods });
    assert.equal(result.assignments.length, 20);
    assert.deepEqual(Object.values(countByPeriod(result)).sort(), [5, 5, 5, 5]);
  });

  it('rejects duplicate staff ids and duplicate period ids', () => {
    assert.throws(
      () => solveLeaveLottery({
        staff: [{ id: 'S1', preferences: [] }, { id: 'S1', preferences: [] }],
        periods: [{ id: 'P1', capacity: 1 }],
      }),
      /Duplicate staff id/,
    );
    assert.throws(
      () => solveLeaveLottery({
        staff: [{ id: 'S1', preferences: [] }],
        periods: [{ id: 'P1', capacity: 1 }, { id: 'P1', capacity: 1 }],
      }),
      /Duplicate period id/,
    );
  });

  it('rejects unknown periods, personal names, and invalid capacities', () => {
    assert.throws(
      () => solveLeaveLottery({
        staff: [{ id: 'S1', preferences: ['P9'] }],
        periods: [{ id: 'P1', capacity: 1 }],
      }),
      /unknown period/,
    );
    assert.throws(
      () => solveLeaveLottery({
        staff: [{ id: 'Alice Smith', preferences: ['P1'] }],
        periods: [{ id: 'P1', capacity: 1 }],
      }),
      /synthetic identifier/,
    );
    assert.throws(
      () => solveLeaveLottery({
        staff: [{ id: 'S1', preferences: ['P1'] }],
        periods: [{ id: 'P1', capacity: 0 }],
      }),
      /capacity/,
    );
  });

  it('states the zero-deadlock proof and privacy note', () => {
    const result = solveLeaveLottery({
      staff: [{ id: 'S1', preferences: ['P1'] }],
      periods: [{ id: 'P1', capacity: 1 }],
    });
    assert.equal(result.proof.solver, 'Dinic max-flow');
    assert.equal(result.proof.minCutValue, result.proof.maxFlowValue);
    assert.match(result.proof.explanation, /augmenting path/);
    assert.match(result.privacy, /synthetic/i);
  });
});
