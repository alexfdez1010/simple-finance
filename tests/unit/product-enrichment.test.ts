/** Regression tests for EUR enrichment of custom products. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { computeDashboardData } from '@/lib/domain/services/dashboard-data';
import {
  enrichProductsWithEurValues,
  YahooQuoteUnavailableError,
} from '@/lib/domain/services/product-enrichment';
import { calculateProfitRatesSync } from '@/lib/domain/services/profit-rate-calculator';
import { getCurrencyExpectedReturnVsEur } from '@/lib/infrastructure/currency/currency-history-client';
import { convertProductAmountToEur } from '@/lib/domain/services/product-currency-converter';
import { ensureContributionEurAmounts } from '@/lib/domain/services/contribution-eur-backfill';
import type {
  CustomProduct,
  ValuatedProduct,
  YahooFinanceProduct,
} from '@/lib/domain/models/product.types';

vi.mock('@/lib/infrastructure/yahoo-finance/server-client', () => ({
  fetchYahooQuoteServer: vi.fn(),
}));
vi.mock('@/lib/infrastructure/yahoo-finance/expected-return-client', () => ({
  getYahooExpectedReturn: vi.fn(),
}));
vi.mock('@/lib/infrastructure/currency/currency-history-client', () => ({
  getCurrencyExpectedReturnVsEur: vi.fn().mockResolvedValue(0),
}));
vi.mock('@/lib/domain/services/product-currency-converter', () => ({
  convertProductAmountToEur: vi.fn(),
}));
vi.mock('@/lib/domain/services/contribution-eur-backfill', () => ({
  ensureContributionEurAmounts: vi.fn(),
}));

const timestamp = new Date('2026-04-01T00:00:00Z');
const product: CustomProduct = {
  id: 'trade-republic',
  type: 'CUSTOM',
  assetCategory: 'CASH',
  daysToLiquidity: 0,
  name: 'Trade Republic',
  quantity: 1,
  createdAt: timestamp,
  updatedAt: timestamp,
  custom: {
    id: 'trade-republic-data',
    annualReturnRate: 0.0182,
    reinvestInterest: true,
    currency: 'EUR',
    contributions: [
      {
        id: 'initial-deposit',
        amount: 3_000,
        amountEur: 3_000,
        date: timestamp,
        note: null,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
      {
        id: 'extra-deposit',
        amount: 496.76,
        amountEur: 496.76,
        date: new Date('2026-08-01T00:00:00Z'),
        note: null,
        createdAt: timestamp,
        updatedAt: timestamp,
      },
    ],
  },
};

const yahooProduct: YahooFinanceProduct = {
  id: 'apple',
  type: 'YAHOO_FINANCE',
  assetCategory: 'STOCKS',
  daysToLiquidity: 2,
  name: 'Apple',
  quantity: 2,
  createdAt: timestamp,
  updatedAt: timestamp,
  yahoo: {
    id: 'apple-data',
    symbol: 'AAPL',
    purchasePrice: 100,
    purchaseDate: timestamp,
  },
};

describe('enrichProductsWithEurValues', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-09-04T00:00:00Z'));
    vi.mocked(ensureContributionEurAmounts).mockImplementation(
      async (products) => products,
    );
    vi.mocked(convertProductAmountToEur).mockImplementation(
      async (amount) => amount,
    );
  });

  afterEach(() => vi.useRealTimers());

  it('uses all contributed EUR, not a valuation snapshot, as return basis', async () => {
    const [enriched] = await enrichProductsWithEurValues([product]);
    const { performersData } = computeDashboardData([enriched], []);

    expect(enriched.investedEur).toBe(3_496.76);
    expect(enriched.currentValueEur).toBeGreaterThan(enriched.investedEur);
    expect(performersData[0].returnValue).toBeCloseTo(
      enriched.currentValueEur - 3_496.76,
      8,
    );
    expect(performersData[0].returnPct).toBeGreaterThan(0);
    expect(convertProductAmountToEur).toHaveBeenCalledTimes(1);
  });

  it('propagates simple-interest values to dashboard totals, profit and simulation metadata', async () => {
    const simple = {
      ...product,
      custom: {
        ...product.custom,
        reinvestInterest: false,
        annualReturnRate: 0.1,
        contributions: [
          {
            ...product.custom.contributions[0],
            amount: 1000,
            amountEur: 1000,
            date: new Date('2025-09-04T00:00:00Z'),
          },
        ],
      },
    };
    const [enriched] = await enrichProductsWithEurValues([simple]);
    expect(enriched.currentValueEur).toBeCloseTo(1100);
    expect(enriched.investedEur).toBe(1000);
    expect(enriched.expectedAnnualReturn).toBeCloseTo(100 / 1100);
    expect(enriched.simpleInterest).toEqual({
      principalEur: 1000,
      annualRate: 0.1,
      fxAnnualRate: 0,
    });
    const dashboard = computeDashboardData([enriched], []);
    expect(dashboard.stats.totalValue).toBeCloseTo(1100);
    expect(dashboard.stats.totalInvestment).toBe(1000);
    expect(dashboard.liquidityCurve[0].cash).toBeCloseTo(1100);
    expect(dashboard.performersData[0].returnValue).toBeCloseTo(100);
  });

  it('throws before snapshot persistence when strict Yahoo pricing fails', async () => {
    const fetchYahooQuote = vi.fn().mockResolvedValue(null);

    await expect(
      enrichProductsWithEurValues([yahooProduct], {
        fetchYahooQuote,
        failOnMissingYahooQuote: true,
      }),
    ).rejects.toEqual(new YahooQuoteUnavailableError('apple', 'AAPL'));
    expect(fetchYahooQuote).toHaveBeenCalledTimes(1);
  });

  it('keeps the dashboard tolerant of a missing Yahoo quote', async () => {
    const [enriched] = await enrichProductsWithEurValues([yahooProduct], {
      fetchYahooQuote: vi.fn().mockResolvedValue(null),
    });

    expect(enriched.currentValueEur).toBe(0);
    expect(enriched.investedEur).toBe(200);
  });

  it('enriches an EUR valuated product and feeds CAGR into profit rates and dashboard data', async () => {
    const valuated: ValuatedProduct = {
      id: 'jim-bot',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 2,
      name: 'Jim Bot Fund',
      quantity: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
      valuated: {
        id: 'jim-bot-data',
        currency: 'EUR',
        contributions: [],
        valuations: [
          {
            id: 'v1',
            value: 1000,
            valueEur: 1000,
            date: new Date('2025-09-04T00:00:00Z'),
            note: 'Initial',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            id: 'v2',
            value: 1200,
            valueEur: 1200,
            date: new Date('2026-09-04T00:00:00Z'),
            note: 'Year 1',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      },
    };

    const [enriched] = await enrichProductsWithEurValues([valuated]);
    expect(enriched.currentValueEur).toBe(1200);
    expect(enriched.investedEur).toBe(1000);
    expect(enriched.expectedAnnualReturn).toBeCloseTo(0.2, 8);

    const profitRates = calculateProfitRatesSync([enriched]);
    expect(profitRates.annual).toBeCloseTo(240, 2);
    expect(profitRates.annualPct).toBeCloseTo(20, 2);

    const dashboard = computeDashboardData([enriched], []);
    expect(dashboard.performersData[0].symbol).toBe('Valuated');
    expect(dashboard.performersData[0].returnPct).toBeCloseTo(20, 4);
    expect(dashboard.currencyAllocation).toEqual([
      { currency: 'EUR', value: 1200 },
    ]);
  });

  it('compounds non-EUR valuated CAGR with FX appreciation and falls back when valueEur is null', async () => {
    vi.mocked(convertProductAmountToEur).mockImplementation(
      async (amount) => amount * 0.9,
    );
    vi.mocked(getCurrencyExpectedReturnVsEur).mockResolvedValueOnce(0.05);

    const usdValuated: ValuatedProduct = {
      id: 'usd-agent',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 1,
      name: 'USD AI Fund',
      quantity: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
      valuated: {
        id: 'usd-agent-data',
        currency: 'USD',
        contributions: [],
        valuations: [
          {
            id: 'v1',
            value: 1000,
            valueEur: null,
            date: new Date('2025-09-04T00:00:00Z'),
            note: null,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            id: 'v2',
            value: 1200,
            valueEur: null,
            date: new Date('2026-09-04T00:00:00Z'),
            note: null,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      },
    };

    const [enriched] = await enrichProductsWithEurValues([usdValuated]);
    expect(enriched.currentValueEur).toBe(1080);
    expect(enriched.investedEur).toBe(900);
    // (1 + 0.2) * (1 + 0.05) - 1 = 0.26
    expect(enriched.expectedAnnualReturn).toBeCloseTo(0.26, 8);
  });

  it('returns null expectedAnnualReturn when valuated product has fewer than 2 valuations', async () => {
    const singlePoint: ValuatedProduct = {
      id: 'new-fund',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 0,
      name: 'New Fund',
      quantity: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
      valuated: {
        id: 'new-fund-data',
        currency: 'EUR',
        contributions: [],
        valuations: [
          {
            id: 'v1',
            value: 500,
            valueEur: 500,
            date: timestamp,
            note: null,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      },
    };

    const [enriched] = await enrichProductsWithEurValues([singlePoint]);
    expect(enriched.currentValueEur).toBe(500);
    expect(enriched.investedEur).toBe(500);
    expect(enriched.expectedAnnualReturn).toBeNull();
  });

  it('uses signed contributions for real net invested and XIRR on EUR valuated products', async () => {
    const start = new Date('2025-09-04T00:00:00Z');
    const mid = new Date('2026-03-05T00:00:00Z');
    const end = new Date('2026-09-04T00:00:00Z');
    const afterEnd = new Date('2026-09-10T00:00:00Z');

    const valuated: ValuatedProduct = {
      id: 'jim-real',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 2,
      name: 'Jim Bot Real',
      quantity: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
      valuated: {
        id: 'jim-real-data',
        currency: 'EUR',
        valuations: [
          {
            id: 'v1',
            value: 1000,
            valueEur: 1000,
            date: start,
            note: 'Initial',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            id: 'v2',
            value: 2000,
            valueEur: 2000,
            date: end,
            note: 'Latest',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
        contributions: [
          {
            id: 'c1',
            amount: 1000,
            amountEur: 1000,
            date: start,
            note: 'Initial investment',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            id: 'c2',
            amount: 1000,
            amountEur: 1000,
            date: mid,
            note: 'Top-up',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            id: 'c-future',
            amount: 500,
            amountEur: 500,
            date: afterEnd,
            note: 'After latest valuation',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      },
    };

    const [enriched] = await enrichProductsWithEurValues([valuated]);
    expect(enriched.currentValueEur).toBe(2000);
    expect(enriched.investedEur).toBe(2000);
    expect(enriched.expectedAnnualReturn).toBeCloseTo(0, 8);

    const dashboard = computeDashboardData([enriched], []);
    expect(dashboard.performersData[0].returnValue).toBeCloseTo(0, 8);
  });

  it('handles negative withdrawals and non-EUR FX compounding with XIRR on valuated products', async () => {
    vi.mocked(convertProductAmountToEur).mockImplementation(
      async (amount) => amount * 0.9,
    );
    vi.mocked(getCurrencyExpectedReturnVsEur).mockResolvedValueOnce(0.05);

    const start = new Date('2025-09-04T00:00:00Z');
    const mid = new Date('2026-03-05T12:00:00Z');
    const end = new Date('2026-09-04T00:00:00Z');

    const usdWithWithdrawal: ValuatedProduct = {
      id: 'usd-withdrawn',
      type: 'VALUATED',
      assetCategory: 'STOCKS',
      daysToLiquidity: 1,
      name: 'USD Profit Taken',
      quantity: 1,
      createdAt: timestamp,
      updatedAt: timestamp,
      valuated: {
        id: 'usd-w-data',
        currency: 'USD',
        valuations: [
          {
            id: 'v1',
            value: 1000,
            valueEur: 900,
            date: start,
            note: null,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            id: 'v2',
            value: 200,
            valueEur: 180,
            date: end,
            note: null,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
        contributions: [
          {
            id: 'c1',
            amount: 1000,
            amountEur: 900,
            date: start,
            note: 'Initial',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            id: 'c2',
            amount: -1500,
            amountEur: null,
            date: mid,
            note: 'Took profits',
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ],
      },
    };

    const [enriched] = await enrichProductsWithEurValues([usdWithWithdrawal]);
    // Current value: 200 * 0.9 = 180 EUR
    expect(enriched.currentValueEur).toBe(180);
    // Net invested: 900 + (-1500 * 0.9) = -450 EUR
    expect(enriched.investedEur).toBe(-450);
    // Real gain = 180 - (-450) = +630 EUR
    expect(enriched.currentValueEur - enriched.investedEur).toBe(630);

    const expectedU = (15 + Math.sqrt(225 + 80)) / 20;
    const expectedNativeXirr = expectedU * expectedU - 1;
    const expectedCombined = (1 + expectedNativeXirr) * 1.05 - 1;
    expect(enriched.expectedAnnualReturn).toBeCloseTo(expectedCombined, 5);
  });
});
