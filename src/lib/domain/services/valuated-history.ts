/**
 * Builds the EUR history series and expected return for a valuated product
 * by merging daily snapshots with recorded dated valuations.
 *
 * @module domain/services/valuated-history
 */

import type { ValuatedProduct } from '@/lib/domain/models/product.types';
import { getCurrencyExpectedReturnVsEur } from '@/lib/infrastructure/currency/currency-history-client';
import { combineExpectedReturn } from './custom-expected-return';
import { convertProductAmountToEur } from './product-currency-converter';
import {
  computeValuatedRealAnnualReturn,
  getLatestValuation,
  sortValuations,
} from './valuated-product-calculator';

export interface ValuatedHistoryPoint {
  date: string;
  value: number;
}

export interface ValuatedHistorySummary {
  history: ValuatedHistoryPoint[];
  expectedAnnualReturn: number | null;
}

/**
 * Merges daily EUR snapshots with recorded dated valuations and computes the
 * product's EUR-denominated expected annual return (CAGR + FX compounding).
 *
 * Recorded valuations fill in history even before daily cron snapshots exist
 * and take precedence over snapshots on the same calendar date.
 *
 * @param product - Valuated product with its recorded valuations
 * @param snapshots - Daily EUR snapshots from persistence
 * @param today - Current UTC ISO date (YYYY-MM-DD) for the live endpoint
 * @returns Chronologically sorted EUR series and expected annual return
 */
export async function buildValuatedHistory(
  product: ValuatedProduct,
  snapshots: readonly { date: Date; value: number }[],
  today: string,
): Promise<ValuatedHistorySummary> {
  const byDate = new Map<string, number>();
  for (const snapshot of snapshots) {
    byDate.set(snapshot.date.toISOString().slice(0, 10), snapshot.value);
  }

  const currency = product.valuated.currency;
  const sorted = sortValuations(product.valuated.valuations);
  const valuationEurValues = await Promise.all(
    sorted.map((v) =>
      v.valueEur != null
        ? Promise.resolve(v.valueEur)
        : convertProductAmountToEur(v.value, currency),
    ),
  );

  for (let i = 0; i < sorted.length; i += 1) {
    const dateKey = sorted[i].date.toISOString().slice(0, 10);
    byDate.set(dateKey, valuationEurValues[i]);
  }

  const latest = getLatestValuation(sorted);
  const nativeReturn = computeValuatedRealAnnualReturn(
    sorted,
    product.valuated.contributions,
  );

  const [liveTodayEur, fxGeomean] = await Promise.all([
    latest ? convertProductAmountToEur(latest.value, currency) : null,
    nativeReturn != null && currency.toUpperCase() !== 'EUR'
      ? getCurrencyExpectedReturnVsEur(currency)
      : null,
  ]);

  if (liveTodayEur != null) {
    byDate.set(today, liveTodayEur);
  }

  const history = Array.from(byDate.entries())
    .map(([date, value]) => ({ date, value }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const expectedAnnualReturn =
    nativeReturn == null
      ? null
      : currency.toUpperCase() === 'EUR'
        ? nativeReturn
        : combineExpectedReturn(nativeReturn, fxGeomean);

  return { history, expectedAnnualReturn };
}
