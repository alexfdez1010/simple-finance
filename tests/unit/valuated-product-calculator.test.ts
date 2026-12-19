import { describe, expect, it } from 'vitest';
import {
  computeValuatedAnnualReturn,
  extrapolateValuatedValue,
  extrapolateValuatedValueAtDate,
  getEarliestValuation,
  getLatestValuation,
  sortValuations,
} from '@/lib/domain/services/valuated-product-calculator';

describe('valuated-product-calculator', () => {
  describe('sortValuations / earliest / latest', () => {
    it('returns null for earliest and latest when empty', () => {
      expect(sortValuations([])).toEqual([]);
      expect(getEarliestValuation([])).toBeNull();
      expect(getLatestValuation([])).toBeNull();
    });

    it('sorts chronologically without mutating input and breaks ties by createdAt then id', () => {
      const input = [
        {
          id: 'b',
          value: 1200,
          date: new Date('2026-06-01T00:00:00Z'),
          createdAt: new Date('2026-06-01T12:00:00Z'),
        },
        {
          id: 'a',
          value: 1100,
          date: new Date('2026-06-01T00:00:00Z'),
          createdAt: new Date('2026-06-01T12:00:00Z'),
        },
        {
          id: 'early',
          value: 1000,
          date: new Date('2026-01-01T00:00:00Z'),
          createdAt: new Date('2026-01-02T00:00:00Z'),
        },
        {
          id: 'mid-first',
          value: 1050,
          date: new Date('2026-06-01T00:00:00Z'),
          createdAt: new Date('2026-06-01T08:00:00Z'),
        },
      ];
      const snapshot = structuredClone(input);

      const sorted = sortValuations(input);
      expect(sorted.map((v) => v.id)).toEqual(['early', 'mid-first', 'a', 'b']);
      expect(input).toEqual(snapshot);
      expect(getEarliestValuation(input)?.id).toBe('early');
      expect(getLatestValuation(input)?.id).toBe('b');
    });
  });

  describe('computeValuatedAnnualReturn', () => {
    it('returns null for 0 or 1 valuation', () => {
      expect(computeValuatedAnnualReturn([])).toBeNull();
      expect(
        computeValuatedAnnualReturn([
          { id: '1', value: 1000, date: new Date('2026-01-01T00:00:00Z') },
        ]),
      ).toBeNull();
    });

    it('computes exact annual CAGR over 365 days', () => {
      const cagr = computeValuatedAnnualReturn([
        { id: '1', value: 1000, date: new Date('2025-01-01T00:00:00Z') },
        { id: '2', value: 1200, date: new Date('2026-01-01T00:00:00Z') },
      ]);
      expect(cagr).toBeCloseTo(0.2, 8);
    });

    it('computes annualized CAGR for sub-year and multi-point out-of-order series', () => {
      // 182.5 days from 1000 -> 1100 should annualize to 1.1^2 - 1 = 0.21
      const start = new Date('2026-01-01T00:00:00Z');
      const mid = new Date(start.getTime() + 90 * 86_400_000);
      const end = new Date(start.getTime() + 182.5 * 86_400_000);

      const cagr = computeValuatedAnnualReturn([
        { id: 'end', value: 1100, date: end },
        { id: 'start', value: 1000, date: start },
        { id: 'mid', value: 1500, date: mid },
      ]);
      expect(cagr).toBeCloseTo(0.21, 8);
    });

    it('handles negative returns (losses) cleanly', () => {
      const cagr = computeValuatedAnnualReturn([
        { id: '1', value: 1000, date: new Date('2025-01-01T00:00:00Z') },
        { id: '2', value: 800, date: new Date('2026-01-01T00:00:00Z') },
      ]);
      expect(cagr).toBeCloseTo(-0.2, 8);
    });

    it('returns null for same-day valuations (elapsedDays <= 0)', () => {
      const day = new Date('2026-05-10T00:00:00Z');
      expect(
        computeValuatedAnnualReturn([
          { id: '1', value: 1000, date: day },
          { id: '2', value: 1100, date: day },
        ]),
      ).toBeNull();
    });

    it('ignores zero or negative valuations and returns null when < 2 positive exist', () => {
      expect(
        computeValuatedAnnualReturn([
          { id: '1', value: 0, date: new Date('2025-01-01T00:00:00Z') },
          { id: '2', value: 1000, date: new Date('2026-01-01T00:00:00Z') },
        ]),
      ).toBeNull();

      expect(
        computeValuatedAnnualReturn([
          { id: '0', value: -50, date: new Date('2024-01-01T00:00:00Z') },
          { id: '1', value: 1000, date: new Date('2025-01-01T00:00:00Z') },
          { id: '2', value: 1150, date: new Date('2026-01-01T00:00:00Z') },
        ]),
      ).toBeCloseTo(0.15, 8);
    });

    it('returns null instead of Infinity when a very short interval overflows', () => {
      const start = new Date('2026-01-01T00:00:00Z');
      const oneSecondLater = new Date(start.getTime() + 1000);
      expect(
        computeValuatedAnnualReturn([
          { id: '1', value: 1000, date: start },
          { id: '2', value: 2000, date: oneSecondLater },
        ]),
      ).toBeNull();
    });
  });

  describe('extrapolateValuatedValue', () => {
    it('projects value forward using compound annualized return', () => {
      expect(extrapolateValuatedValue(1000, 0.1, 0)).toBe(1000);
      expect(extrapolateValuatedValue(1000, 0.1, 365)).toBeCloseTo(1100, 8);
      expect(extrapolateValuatedValue(1000, -0.2, 365)).toBeCloseTo(800, 8);
    });

    it('rejects invalid inputs or overflow', () => {
      expect(extrapolateValuatedValue(-10, 0.1, 30)).toBeNull();
      expect(extrapolateValuatedValue(1000, -1, 30)).toBeNull();
      expect(extrapolateValuatedValue(1000, 0.1, -5)).toBeNull();
      expect(extrapolateValuatedValue(1000, Number.NaN, 30)).toBeNull();
    });

    it('extrapolates to a future date and rejects earlier dates', () => {
      const latest = {
        id: '1',
        value: 2000,
        date: new Date('2026-01-01T00:00:00Z'),
      };
      expect(
        extrapolateValuatedValueAtDate(
          latest,
          0.15,
          new Date('2027-01-01T00:00:00Z'),
        ),
      ).toBeCloseTo(2300, 8);
      expect(
        extrapolateValuatedValueAtDate(
          latest,
          0.15,
          new Date('2025-12-31T00:00:00Z'),
        ),
      ).toBeNull();
    });
  });
});
