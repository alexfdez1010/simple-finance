import { describe, expect, it } from 'vitest';
import {
  calculateValuatedNetInvested,
  computeValuatedAnnualReturn,
  computeValuatedRealAnnualReturn,
  computeValuatedXirr,
  sortValuatedContributions,
} from '@/lib/domain/services/valuated-product-calculator';

const DAY_MS = 86_400_000;

/** Evaluates NPV residual of cash flows at annualized rate `r` for verification. */
function evaluateXirrResidual(
  flows: Array<{ amount: number; date: Date }>,
  endDate: Date,
  rate: number,
): number {
  return flows.reduce((sum, flow) => {
    const years = (endDate.getTime() - flow.date.getTime()) / DAY_MS / 365;
    return sum + flow.amount * Math.pow(1 + rate, years);
  }, 0);
}

describe('valuated-xirr', () => {
  describe('single contribution equals exact CAGR', () => {
    it('matches CAGR over 365 days', () => {
      const start = new Date('2025-01-01T00:00:00Z');
      const end = new Date('2026-01-01T00:00:00Z');
      const xirr = computeValuatedXirr([{ amount: 1000, date: start }], {
        value: 1200,
        date: end,
      });
      const cagr = computeValuatedAnnualReturn([
        { value: 1000, date: start },
        { value: 1200, date: end },
      ]);
      expect(xirr).not.toBeNull();
      expect(xirr).toBeCloseTo(0.2, 10);
      expect(xirr).toBeCloseTo(cagr!, 10);
    });

    it('matches CAGR over sub-year span (182.5 days)', () => {
      const start = new Date('2026-01-01T00:00:00Z');
      const end = new Date(start.getTime() + 182.5 * DAY_MS);
      const xirr = computeValuatedXirr([{ amount: 1000, date: start }], {
        value: 1100,
        date: end,
      });
      const cagr = computeValuatedAnnualReturn([
        { value: 1000, date: start },
        { value: 1100, date: end },
      ]);
      expect(xirr).toBeCloseTo(0.21, 10);
      expect(xirr).toBeCloseTo(cagr!, 10);
    });
  });

  describe('positive contributions (deposits)', () => {
    it('returns 0% when deposits match terminal value (deposits do not inflate return)', () => {
      const xirr = computeValuatedXirr(
        [
          { amount: 1000, date: new Date('2025-01-01T00:00:00Z') },
          { amount: 1000, date: new Date('2025-07-02T00:00:00Z') },
        ],
        { value: 2000, date: new Date('2026-01-01T00:00:00Z') },
      );
      expect(xirr).toBeCloseTo(0, 10);
    });

    it('computes exact XIRR for mid-year deposit plus growth', () => {
      const t0 = new Date('2025-01-01T00:00:00Z');
      const tMid = new Date(t0.getTime() + 182.5 * DAY_MS);
      const tEnd = new Date(t0.getTime() + 365 * DAY_MS);

      // -1000 * u^2 - 1000 * u + 2300 = 0 where u = (1+r)^0.5
      const expectedU = (-10 + Math.sqrt(100 + 920)) / 20;
      const expectedRate = expectedU * expectedU - 1;

      const xirr = computeValuatedXirr(
        [
          { amount: 1000, date: t0 },
          { amount: 1000, date: tMid },
        ],
        { value: 2300, date: tEnd },
      );
      expect(xirr).toBeCloseTo(expectedRate, 9);
    });

    it('combines multiple deposits on the same day and satisfies NPV = 0', () => {
      const d1 = new Date('2025-01-01T08:00:00Z');
      const d1b = new Date('2025-01-01T16:00:00Z');
      const d2 = new Date('2025-05-01T00:00:00Z');
      const d3 = new Date('2025-09-15T00:00:00Z');
      const end = new Date('2026-01-01T00:00:00Z');

      const xirr = computeValuatedXirr(
        [
          { amount: 600, date: d1 },
          { amount: 400, date: d1b },
          { amount: 500, date: d2 },
          { amount: 300, date: d3 },
        ],
        { value: 2150, date: end },
      );
      expect(xirr).not.toBeNull();
      expect(xirr!).toBeGreaterThan(0.2);

      const residual = evaluateXirrResidual(
        [
          { amount: -1000, date: d1b },
          { amount: -500, date: d2 },
          { amount: -300, date: d3 },
          { amount: 2150, date: end },
        ],
        end,
        xirr!,
      );
      expect(Math.abs(residual)).toBeLessThan(1e-7);
    });
  });

  describe('negative contributions (withdrawals)', () => {
    it('returns 0% when partial withdrawal plus remaining value equals initial deposit', () => {
      const xirr = computeValuatedXirr(
        [
          { amount: 1000, date: new Date('2025-01-01T00:00:00Z') },
          { amount: -500, date: new Date('2025-07-02T00:00:00Z') },
        ],
        { value: 500, date: new Date('2026-01-01T00:00:00Z') },
      );
      expect(xirr).toBeCloseTo(0, 10);
    });

    it('computes accurate XIRR even when withdrawals exceed initial capital (net invested <= 0)', () => {
      const t0 = new Date('2025-01-01T00:00:00Z');
      const tMid = new Date(t0.getTime() + 182.5 * DAY_MS);
      const tEnd = new Date(t0.getTime() + 365 * DAY_MS);

      // -1000 * u^2 + 1500 * u + 200 = 0 => 10u^2 - 15u - 2 = 0
      const expectedU = (15 + Math.sqrt(225 + 80)) / 20;
      const expectedRate = expectedU * expectedU - 1;

      const xirr = computeValuatedXirr(
        [
          { amount: 1000, date: t0 },
          { amount: -1500, date: tMid },
        ],
        { value: 200, date: tEnd },
      );
      expect(xirr).toBeCloseTo(expectedRate, 9);
    });

    it('computes realized IRR when full balance is withdrawn and terminal value is 0', () => {
      const t0 = new Date('2025-01-01T00:00:00Z');
      const tMid = new Date(t0.getTime() + 182.5 * DAY_MS);
      const tEnd = new Date(t0.getTime() + 365 * DAY_MS);

      // Put 1000 in, took 1100 out after half a year, 0 left -> 1.1^2 - 1 = 0.21
      const xirr = computeValuatedXirr(
        [
          { amount: 1000, date: t0 },
          { amount: -1100, date: tMid },
        ],
        { value: 0, date: tEnd },
      );
      expect(xirr).toBeCloseTo(0.21, 9);
    });
  });

  describe('negative returns, high returns, and edge cases', () => {
    it('converges for steep negative returns with multiple cash flows', () => {
      const t0 = new Date('2025-01-01T00:00:00Z');
      const tMid = new Date(t0.getTime() + 182.5 * DAY_MS);
      const tEnd = new Date(t0.getTime() + 365 * DAY_MS);

      // -1000*u^2 + 300*u + 500 = 0 => 10u^2 - 3u - 5 = 0
      const expectedU = (3 + Math.sqrt(9 + 200)) / 20;
      const expectedRate = expectedU * expectedU - 1;

      const xirr = computeValuatedXirr(
        [
          { amount: 1000, date: t0 },
          { amount: -300, date: tMid },
        ],
        { value: 500, date: tEnd },
      );
      expect(xirr).toBeCloseTo(expectedRate, 9);
      expect(xirr!).toBeLessThan(0);

      // Severe -95% loss over 1 year with a mid-year deposit
      const severeLoss = computeValuatedXirr(
        [
          { amount: 1000, date: t0 },
          { amount: 500, date: tMid },
        ],
        { value: 75, date: tEnd },
      );
      expect(severeLoss).not.toBeNull();
      expect(severeLoss!).toBeLessThan(-0.9);
      expect(severeLoss!).toBeGreaterThan(-1);
    });

    it('converges for high positive returns (+500%)', () => {
      const t0 = new Date('2025-01-01T00:00:00Z');
      const tMid = new Date(t0.getTime() + 182.5 * DAY_MS);
      const tEnd = new Date(t0.getTime() + 365 * DAY_MS);

      const xirr = computeValuatedXirr(
        [
          { amount: 1000, date: t0 },
          { amount: 500, date: tMid },
        ],
        { value: 7500, date: tEnd },
      );
      expect(xirr).not.toBeNull();
      expect(xirr!).toBeGreaterThan(4);
      const residual = evaluateXirrResidual(
        [
          { amount: -1000, date: t0 },
          { amount: -500, date: tMid },
          { amount: 7500, date: tEnd },
        ],
        tEnd,
        xirr!,
      );
      expect(Math.abs(residual)).toBeLessThan(1e-6);
    });

    it('ignores contributions dated after latestValuation.date', () => {
      const t0 = new Date('2025-01-01T00:00:00Z');
      const tEnd = new Date('2026-01-01T00:00:00Z');
      const tFuture = new Date('2026-02-01T00:00:00Z');

      const xirr = computeValuatedXirr(
        [
          { amount: 1000, date: t0 },
          { amount: 5000, date: tFuture },
        ],
        { value: 1200, date: tEnd },
      );
      expect(xirr).toBeCloseTo(0.2, 10);
    });

    it('returns null for 0 points, same-day spans, single-sign flows, or invalid values', () => {
      const day = new Date('2026-01-01T00:00:00Z');
      // 0 contributions
      expect(computeValuatedXirr([], { value: 1000, date: day })).toBeNull();
      // Single point on same day
      expect(
        computeValuatedXirr([{ amount: 1000, date: day }], {
          value: 1000,
          date: day,
        }),
      ).toBeNull();
      // Same UTC day different hours
      expect(
        computeValuatedXirr(
          [{ amount: 1000, date: new Date('2026-01-01T08:00:00Z') }],
          { value: 1100, date: new Date('2026-01-01T18:00:00Z') },
        ),
      ).toBeNull();
      // All deposits, 0 terminal value (no positive CF)
      expect(
        computeValuatedXirr(
          [{ amount: 1000, date: new Date('2025-01-01T00:00:00Z') }],
          { value: 0, date: day },
        ),
      ).toBeNull();
      // Negative valuation
      expect(
        computeValuatedXirr(
          [{ amount: 1000, date: new Date('2025-01-01T00:00:00Z') }],
          { value: -100, date: day },
        ),
      ).toBeNull();
      // Overflow guard (10x in 1 day -> 10^365 overflows Infinity)
      expect(
        computeValuatedXirr(
          [{ amount: 1000, date: new Date('2026-01-01T00:00:00Z') }],
          { value: 10_000, date: new Date('2026-01-02T00:00:00Z') },
        ),
      ).toBeNull();
    });
  });

  describe('computeValuatedRealAnnualReturn and helpers', () => {
    it('uses XIRR when contributions exist and falls back to CAGR when empty', () => {
      const t0 = new Date('2025-01-01T00:00:00Z');
      const tMid = new Date('2025-07-02T00:00:00Z');
      const tEnd = new Date('2026-01-01T00:00:00Z');
      const valuations = [
        { value: 1000, date: t0 },
        { value: 2000, date: tEnd },
      ];

      // Without contributions: CAGR says +100%
      expect(computeValuatedRealAnnualReturn(valuations, [])).toBeCloseTo(1, 8);
      // With a +1000 deposit mid-year: real XIRR is 0%
      expect(
        computeValuatedRealAnnualReturn(valuations, [
          { amount: 1000, date: t0 },
          { amount: 1000, date: tMid },
        ]),
      ).toBeCloseTo(0, 8);
    });

    it('sorts contributions deterministically and sums signed net invested', () => {
      const sorted = sortValuatedContributions([
        { id: 'b', amount: -200, date: new Date('2026-03-01T00:00:00Z') },
        { id: 'a', amount: 1000, date: new Date('2026-01-01T00:00:00Z') },
        { id: 'c', amount: 500, date: new Date('2026-03-01T00:00:00Z') },
      ]);
      expect(sorted.map((c) => c.id)).toEqual(['a', 'b', 'c']);
      expect(calculateValuatedNetInvested(sorted)).toBe(1300);
    });
  });
});
