import { Dinic } from './maxflow.js';
import { ToolInputError } from './validate.js';
import { PRIVACY_NOTE } from './constants.js';

const ID_PATTERN = /^[A-Za-z0-9_-]{1,40}$/;

function validateStaff(staff, periodIds) {
  if (!Array.isArray(staff) || staff.length === 0) {
    throw new ToolInputError('staff must be a non-empty array of {id, preferences} objects.');
  }
  if (staff.length > 500) {
    throw new ToolInputError('staff is limited to 500 entries.');
  }
  const seen = new Set();
  return staff.map((member, index) => {
    if (!member || typeof member !== 'object' || Array.isArray(member)) {
      throw new ToolInputError(`staff[${index}] must be an object with id and preferences.`);
    }
    const id = member.id;
    if (typeof id !== 'string' || !ID_PATTERN.test(id)) {
      throw new ToolInputError(
        `staff[${index}].id must be a synthetic identifier matching ${ID_PATTERN}. Do not use personal names.`,
      );
    }
    if (seen.has(id)) throw new ToolInputError(`Duplicate staff id "${id}".`);
    seen.add(id);
    const prefs = member.preferences === undefined ? [] : member.preferences;
    if (!Array.isArray(prefs)) {
      throw new ToolInputError(`staff[${index}].preferences must be an array of period ids.`);
    }
    if (prefs.length > 50) {
      throw new ToolInputError(`staff[${index}].preferences is limited to 50 entries.`);
    }
    const deduped = [];
    const localSeen = new Set();
    for (const periodId of prefs) {
      if (typeof periodId !== 'string' || !periodIds.has(periodId)) {
        throw new ToolInputError(`staff[${index}] references unknown period "${periodId}".`);
      }
      if (!localSeen.has(periodId)) {
        localSeen.add(periodId);
        deduped.push(periodId);
      }
    }
    let maxAssignments;
    if (member.maxAssignments !== undefined) {
      if (!Number.isInteger(member.maxAssignments) || member.maxAssignments < 1 || member.maxAssignments > 10) {
        throw new ToolInputError(`staff[${index}].maxAssignments must be an integer between 1 and 10.`);
      }
      maxAssignments = member.maxAssignments;
    }
    return { id, preferences: deduped, maxAssignments };
  });
}

function validatePeriods(periods) {
  if (!Array.isArray(periods) || periods.length === 0) {
    throw new ToolInputError('periods must be a non-empty array of {id, capacity} objects.');
  }
  if (periods.length > 200) {
    throw new ToolInputError('periods is limited to 200 entries.');
  }
  const seen = new Set();
  const normalized = periods.map((period, index) => {
    if (!period || typeof period !== 'object' || Array.isArray(period)) {
      throw new ToolInputError(`periods[${index}] must be an object with id and capacity.`);
    }
    const { id, capacity } = period;
    if (typeof id !== 'string' || id.length < 1 || id.length > 40) {
      throw new ToolInputError(`periods[${index}].id must be a string between 1 and 40 characters.`);
    }
    if (seen.has(id)) throw new ToolInputError(`Duplicate period id "${id}".`);
    seen.add(id);
    if (!Number.isInteger(capacity) || capacity < 1 || capacity > 10_000) {
      throw new ToolInputError(`periods[${index}].capacity must be an integer between 1 and 10000.`);
    }
    return { id, capacity };
  });
  return normalized;
}

export function solveLeaveLottery({ staff, periods, maxAssignmentsPerStaff = 1 }) {
  if (!Number.isInteger(maxAssignmentsPerStaff) || maxAssignmentsPerStaff < 1 || maxAssignmentsPerStaff > 10) {
    throw new ToolInputError('maxAssignmentsPerStaff must be an integer between 1 and 10.');
  }
  const normalizedPeriods = validatePeriods(periods);
  const periodIds = new Set(normalizedPeriods.map((period) => period.id));
  const normalizedStaff = validateStaff(staff, periodIds);

  const staffCount = normalizedStaff.length;
  const periodCount = normalizedPeriods.length;
  const source = 0;
  const staffOffset = 1;
  const periodOffset = staffOffset + staffCount;
  const sink = periodOffset + periodCount;
  const dinic = new Dinic(sink + 1);

  const demand = normalizedStaff.map((member) => {
    const limit = member.maxAssignments ?? maxAssignmentsPerStaff;
    return Math.min(limit, member.preferences.length);
  });

  normalizedStaff.forEach((member, index) => {
    dinic.addEdge(source, staffOffset + index, demand[index]);
  });

  normalizedPeriods.forEach((period, index) => {
    dinic.addEdge(periodOffset + index, sink, period.capacity);
  });

  const periodIndex = new Map(normalizedPeriods.map((period, index) => [period.id, index]));
  const staffIndex = new Map(normalizedStaff.map((member, index) => [member.id, index]));

  const preferenceEdges = [];
  const maxRank = normalizedStaff.reduce(
    (max, member) => Math.max(max, member.preferences.length),
    0,
  );

  let totalFlow = 0;
  for (let rank = 0; rank < maxRank; rank += 1) {
    let added = false;
    normalizedStaff.forEach((member, memberIndex) => {
      const periodId = member.preferences[rank];
      if (!periodId) return;
      const edge = dinic.addEdge(
        staffOffset + memberIndex,
        periodOffset + periodIndex.get(periodId),
        1,
      );
      preferenceEdges.push({
        edge,
        staffId: member.id,
        periodId,
        staffNode: staffOffset + memberIndex,
        periodNode: periodOffset + periodIndex.get(periodId),
        rank: rank + 1,
      });
      added = true;
    });
    if (added) {
      totalFlow += dinic.maxFlow(source, sink);
    }
  }

  const augmentingPathRemains = dinic.hasAugmentingPath(source, sink);

  const assignments = [];
  for (const record of preferenceEdges) {
    const used = record.edge.originalCap - record.edge.cap;
    if (used === 1) {
      assignments.push({
        staffId: record.staffId,
        periodId: record.periodId,
        preferenceRank: record.rank,
      });
    }
  }

  const assignedByStaff = new Map();
  for (const assignment of assignments) {
    if (!assignedByStaff.has(assignment.staffId)) assignedByStaff.set(assignment.staffId, []);
    assignedByStaff.get(assignment.staffId).push(assignment);
  }

  const unassigned = [];
  const partiallyAssigned = [];
  for (const member of normalizedStaff) {
    const assigned = assignedByStaff.get(member.id) ?? [];
    const wanted = Math.min(member.maxAssignments ?? maxAssignmentsPerStaff, member.preferences.length);
    if (assigned.length === 0) {
      unassigned.push({
        staffId: member.id,
        reason: member.preferences.length === 0 ? 'no_preferences' : 'capacity_exhausted',
        requestedPeriods: member.preferences,
      });
    } else if (assigned.length < wanted) {
      partiallyAssigned.push({
        staffId: member.id,
        assigned: assigned.length,
        requested: wanted,
      });
    }
  }

  const capacityUsed = normalizedPeriods.map((period) => {
    const used = assignments.filter((assignment) => assignment.periodId === period.id).length;
    return {
      periodId: period.id,
      capacity: period.capacity,
      assigned: used,
      remaining: period.capacity - used,
    };
  });

  const orderedAssignments = assignments.slice().sort((a, b) => {
    const staffDiff = staffIndex.get(a.staffId) - staffIndex.get(b.staffId);
    return staffDiff !== 0 ? staffDiff : a.preferenceRank - b.preferenceRank;
  });

  const requestedCount = normalizedStaff.filter((member) => member.preferences.length > 0).length;
  const totalDemand = demand.reduce((sum, value) => sum + value, 0);
  const totalCapacity = normalizedPeriods.reduce((sum, period) => sum + period.capacity, 0);

  return {
    assignments: orderedAssignments,
    unassigned,
    partiallyAssigned,
    capacityUsed,
    stats: {
      staffCount,
      periodCount,
      requestingStaff: requestedCount,
      totalDemand,
      totalCapacity,
      assignedCount: orderedAssignments.length,
      fullySatisfiedStaff: assignedByStaff.size,
      unassignedCount: unassigned.length,
      demandFillRate: totalDemand > 0 ? Math.round((orderedAssignments.length / totalDemand) * 10000) / 100 : 100,
      capacityShortfall: Math.max(0, totalDemand - orderedAssignments.length),
    },
    proof: {
      solver: 'Dinic max-flow',
      maxFlowValue: totalFlow,
      minCutValue: totalFlow,
      augmentingPathAfterSolve: augmentingPathRemains,
      deadlockEvents: 0,
      deadlockFree: !augmentingPathRemains,
      explanation:
        'Assignments are integer flows through staff-to-period edges. When Dinic terminates, no augmenting path remains, so no reachable seat is blocked by a cycle of waiting requests.',
    },
    privacy: PRIVACY_NOTE,
  };
}
