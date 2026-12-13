import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { buildShiftSwapSummary } from '../src/lib/swap.js';

const REQUESTER = { id: 'S-01', date: '2026-12-24', label: 'Day', hours: 12 };
const PARTNER = { id: 'S-02', date: '2026-12-31', label: 'Night', hours: 12 };

describe('shift-swap summary', () => {
  it('marks an equal-hour trade as balanced', () => {
    const result = buildShiftSwapSummary({ requester: REQUESTER, partner: PARTNER });
    assert.equal(result.balance.requesterNet, 0);
    assert.equal(result.balance.partnerNet, 0);
    assert.equal(result.balance.balanced, true);
    assert.equal(result.balance.status, 'balanced');
    assert.deepEqual(result.warnings, []);
  });

  it('computes uneven net hours and adds a warning', () => {
    const result = buildShiftSwapSummary({
      requester: REQUESTER,
      partner: { ...PARTNER, hours: 8 },
    });
    assert.equal(result.balance.requesterNet, -4);
    assert.equal(result.balance.partnerNet, 4);
    assert.equal(result.balance.status, 'uneven');
    assert.match(result.warnings.join(' '), /imbalance/);
  });

  it('renders Markdown and plain text with synthetic ids only', () => {
    const result = buildShiftSwapSummary({ requester: REQUESTER, partner: PARTNER });
    assert.match(result.markdown, /# Shift swap request swap-/);
    assert.match(result.markdown, /S-01/);
    assert.match(result.markdown, /S-02/);
    assert.match(result.markdown, /Manager checks rest intervals/);
    assert.match(result.text, /Requester S-01/);
    assert.equal(result.approvalRequired, true);
    assert.equal(result.rosterChanged, false);
  });

  it('produces a deterministic request id', () => {
    const first = buildShiftSwapSummary({ requester: REQUESTER, partner: PARTNER });
    const second = buildShiftSwapSummary({ requester: REQUESTER, partner: PARTNER });
    assert.equal(first.requestId, second.requestId);
    assert.match(first.requestId, /^swap-[0-9a-f]{12}$/);
  });

  it('rejects personal names in ids', () => {
    assert.throws(
      () => buildShiftSwapSummary({ requester: { ...REQUESTER, id: 'Alice Smith' }, partner: PARTNER }),
      /synthetic identifier/,
    );
  });

  it('rejects invalid hours and identical ids', () => {
    assert.throws(
      () => buildShiftSwapSummary({ requester: { ...REQUESTER, hours: 0 }, partner: PARTNER }),
      /greater than 0/,
    );
    assert.throws(
      () => buildShiftSwapSummary({ requester: REQUESTER, partner: { ...PARTNER, id: REQUESTER.id } }),
      /different synthetic ids/,
    );
  });

  it('flattens control characters in the optional note', () => {
    const result = buildShiftSwapSummary({
      requester: REQUESTER,
      partner: PARTNER,
      note: 'Family\n event\tplanned',
    });
    assert.equal(result.markdown.includes('Family event planned'), true);
    assert.equal(result.text.includes('Family event planned'), true);
  });

  it('warns when both entries share a date', () => {
    const result = buildShiftSwapSummary({
      requester: REQUESTER,
      partner: { ...PARTNER, date: REQUESTER.date },
    });
    assert.match(result.warnings.join(' '), /same date/);
  });
});
