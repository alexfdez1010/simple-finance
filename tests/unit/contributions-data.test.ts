import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  getInvestedSeries,
  getMonthlyContributions,
} from '@/lib/domain/services/contributions-data';
import { convertProductAmountToEur } from '@/lib/domain/services/product-currency-converter';
import type {
  CustomProduct,
  ValuatedProduct,
} from '@/lib/domain/models/product.types';

vi.mock('@/lib/domain/services/product-currency-converter', () => ({
  convertProductAmountToEur: vi.fn(),
}));

const ts = new Date('2026-01-01T00:00:00Z');

describe('contributions-data with VALUATED contributions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(convertProductAmountToEur).mockImplementation(
      async (amount) => amount * 0.9,
    );
  });

  it('aggregates VALUATED deposits and withdrawals alongside CUSTOM contributions by month', async () => {
    const custom: CustomProduct = {
      id: 'c1',
      type: 'CUSTOM',
      assetCategory: 'CASH',
      daysToLiquidity: 0,
      name: 'Savings',
      quantity: 1,
      createdAt: ts,
      updatedAt: ts,
      custom: {
        id: 'cd1',
        annualReturnRate: 0.03,
        reinvestInterest: true,
        currency: 'EUR',
        contributions: [
          {
            id: 'cc1',
            amount: 500,
            amountEur: 500,
            date: new Date('2026-01-10T00:00:00Z'),
            note: null,
            createdAt: ts,
            updatedAt: ts,
          },
        ],
      },
    };

    const valuated: ValuatedProduct = {
      id: 'v1',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 2,
      name: 'Jim Bot Fund',
      quantity: 1,
      createdAt: ts,
      updatedAt: ts,
      valuated: {
        id: 'vd1',
        currency: 'USD',
        valuations: [
          {
            id: 'val1',
            value: 1000,
            valueEur: 900,
            date: new Date('2026-01-15T00:00:00Z'),
            note: null,
            createdAt: ts,
            updatedAt: ts,
          },
        ],
        contributions: [
          {
            id: 'vc1',
            amount: 1000,
            amountEur: 920,
            date: new Date('2026-01-15T00:00:00Z'),
            note: 'Initial investment',
            createdAt: ts,
            updatedAt: ts,
          },
          {
            id: 'vc2',
            amount: -300,
            amountEur: null,
            date: new Date('2026-02-05T00:00:00Z'),
            note: 'Partial withdrawal',
            createdAt: ts,
            updatedAt: ts,
          },
        ],
      },
    };

    const monthly = await getMonthlyContributions([custom, valuated]);
    expect(monthly).toEqual([
      { month: '2026-01', deposits: 1420, withdrawals: 0, net: 1420 },
      { month: '2026-02', deposits: 0, withdrawals: -270, net: -270 },
    ]);

    const series = await getInvestedSeries(
      [custom, valuated],
      ['2026-01-12', '2026-01-20', '2026-02-10'],
    );
    expect(series).toEqual([
      { date: '2026-01-12', invested: 500 },
      { date: '2026-01-20', invested: 1420 },
      { date: '2026-02-10', invested: 1150 },
    ]);
  });

  it('falls back to earliest valuation in getInvestedSeries when valuated contributions are empty', async () => {
    const valuated: ValuatedProduct = {
      id: 'v2',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 2,
      name: 'Legacy Valuated',
      quantity: 1,
      createdAt: ts,
      updatedAt: ts,
      valuated: {
        id: 'vd2',
        currency: 'EUR',
        valuations: [
          {
            id: 'val1',
            value: 800,
            valueEur: 800,
            date: new Date('2026-01-05T00:00:00Z'),
            note: null,
            createdAt: ts,
            updatedAt: ts,
          },
        ],
        contributions: [],
      },
    };

    const monthly = await getMonthlyContributions([valuated]);
    expect(monthly).toEqual([]);

    const series = await getInvestedSeries(
      [valuated],
      ['2026-01-01', '2026-01-10'],
    );
    expect(series).toEqual([
      { date: '2026-01-01', invested: 0 },
      { date: '2026-01-10', invested: 800 },
    ]);
  });
});
