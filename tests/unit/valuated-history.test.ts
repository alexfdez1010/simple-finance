import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildValuatedHistory } from '@/lib/domain/services/valuated-history';
import { convertProductAmountToEur } from '@/lib/domain/services/product-currency-converter';
import { getCurrencyExpectedReturnVsEur } from '@/lib/infrastructure/currency/currency-history-client';
import type { ValuatedProduct } from '@/lib/domain/models/product.types';

vi.mock('@/lib/domain/services/product-currency-converter', () => ({
  convertProductAmountToEur: vi.fn(),
}));
vi.mock('@/lib/infrastructure/currency/currency-history-client', () => ({
  getCurrencyExpectedReturnVsEur: vi.fn(),
}));

const ts = new Date('2026-01-01T00:00:00Z');

describe('buildValuatedHistory', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getCurrencyExpectedReturnVsEur).mockResolvedValue(0);
    vi.mocked(convertProductAmountToEur).mockImplementation(
      async (amount) => amount,
    );
  });

  it('merges recorded valuations with snapshots and projects expected return', async () => {
    const product: ValuatedProduct = {
      id: 'jim-bot',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 1,
      name: 'Jim Bot Fund',
      quantity: 1,
      createdAt: ts,
      updatedAt: ts,
      valuated: {
        id: 'vd-1',
        currency: 'EUR',
        contributions: [],
        valuations: [
          {
            id: 'v2',
            value: 1200,
            valueEur: 1200,
            date: new Date('2026-01-01T00:00:00Z'),
            note: 'Year end',
            createdAt: ts,
            updatedAt: ts,
          },
          {
            id: 'v1',
            value: 1000,
            valueEur: 1000,
            date: new Date('2025-01-01T00:00:00Z'),
            note: 'Start',
            createdAt: ts,
            updatedAt: ts,
          },
        ],
      },
    };

    const result = await buildValuatedHistory(
      product,
      [{ date: new Date('2025-06-01T00:00:00Z'), value: 1080 }],
      '2026-02-01',
    );

    expect(result.history).toEqual([
      { date: '2025-01-01', value: 1000 },
      { date: '2025-06-01', value: 1080 },
      { date: '2026-01-01', value: 1200 },
      { date: '2026-02-01', value: 1200 },
    ]);
    expect(result.expectedAnnualReturn).toBeCloseTo(0.2, 8);
  });

  it('compounds non-EUR CAGR with FX expectation and falls back when valueEur is null', async () => {
    vi.mocked(convertProductAmountToEur).mockImplementation(
      async (amount) => amount * 0.9,
    );
    vi.mocked(getCurrencyExpectedReturnVsEur).mockResolvedValue(-0.05);

    const product: ValuatedProduct = {
      id: 'usd-fund',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 2,
      name: 'USD Agent Fund',
      quantity: 1,
      createdAt: ts,
      updatedAt: ts,
      valuated: {
        id: 'vd-2',
        currency: 'USD',
        contributions: [],
        valuations: [
          {
            id: 'v1',
            value: 1000,
            valueEur: 950,
            date: new Date('2025-01-01T00:00:00Z'),
            note: null,
            createdAt: ts,
            updatedAt: ts,
          },
          {
            id: 'v2',
            value: 1200,
            valueEur: null,
            date: new Date('2026-01-01T00:00:00Z'),
            note: null,
            createdAt: ts,
            updatedAt: ts,
          },
        ],
      },
    };

    const result = await buildValuatedHistory(product, [], '2026-01-01');
    expect(result.history).toEqual([
      { date: '2025-01-01', value: 950 },
      { date: '2026-01-01', value: 1080 },
    ]);
    // (1 + 0.2) * (1 - 0.05) - 1 = 0.14
    expect(result.expectedAnnualReturn).toBeCloseTo(0.14, 8);
  });

  it('uses cash-flow-adjusted XIRR in history summary when contributions exist', async () => {
    const product: ValuatedProduct = {
      id: 'jim-xirr',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 1,
      name: 'Jim Bot With Deposits',
      quantity: 1,
      createdAt: ts,
      updatedAt: ts,
      valuated: {
        id: 'vd-3',
        currency: 'EUR',
        valuations: [
          {
            id: 'v1',
            value: 1000,
            valueEur: 1000,
            date: new Date('2025-01-01T00:00:00Z'),
            note: 'Start',
            createdAt: ts,
            updatedAt: ts,
          },
          {
            id: 'v2',
            value: 2000,
            valueEur: 2000,
            date: new Date('2026-01-01T00:00:00Z'),
            note: 'End',
            createdAt: ts,
            updatedAt: ts,
          },
        ],
        contributions: [
          {
            id: 'c1',
            amount: 1000,
            amountEur: 1000,
            date: new Date('2025-01-01T00:00:00Z'),
            note: 'Initial investment',
            createdAt: ts,
            updatedAt: ts,
          },
          {
            id: 'c2',
            amount: 1000,
            amountEur: 1000,
            date: new Date('2025-07-02T00:00:00Z'),
            note: 'Mid-year deposit',
            createdAt: ts,
            updatedAt: ts,
          },
        ],
      },
    };

    const result = await buildValuatedHistory(product, [], '2026-01-01');
    expect(result.expectedAnnualReturn).toBeCloseTo(0, 8);
  });
});
