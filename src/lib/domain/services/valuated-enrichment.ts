/**
 * EUR enrichment for valuated products using cash-flow-adjusted real return
 * (XIRR when contributions exist, CAGR fallback otherwise) and real net
 * invested EUR basis.
 *
 * @module domain/services/valuated-enrichment
 */

import 'server-only';
import type {
  ProductWithValue,
  ValuatedContribution,
  ValuatedProduct,
} from '@/lib/domain/models/product.types';
import { getCurrencyExpectedReturnVsEur } from '@/lib/infrastructure/currency/currency-history-client';
import { combineExpectedReturn } from './custom-expected-return';
import { convertProductAmountToEur } from './product-currency-converter';
import {
  computeValuatedRealAnnualReturn,
  getEarliestValuation,
  getLatestValuation,
} from './valuated-product-calculator';

/**
 * Computes the EUR cost basis for a valuated product from its signed
 * contributions on or before `cutoffDate`, falling back to live FX conversion
 * when a contribution's frozen `amountEur` is null.
 *
 * @param contributions - Dated signed contributions
 * @param currency - Parent product currency code
 * @param cutoffDate - Inclusive date cutoff matching the valuation date
 * @returns Net contributed capital in EUR
 */
async function sumValuatedContributionsEur(
  contributions: readonly ValuatedContribution[],
  currency: string,
  cutoffDate: Date,
): Promise<number> {
  const cutoffMs = cutoffDate.getTime();
  const eligible = contributions.filter((c) => c.date.getTime() <= cutoffMs);
  const eurValues = await Promise.all(
    eligible.map((c) =>
      c.amountEur != null
        ? Promise.resolve(c.amountEur)
        : convertProductAmountToEur(c.amount, currency),
    ),
  );
  return eurValues.reduce((sum, value) => sum + value, 0);
}

/**
 * Enriches a valuated product from its dated valuations, signed contributions,
 * and currency FX rates.
 *
 * - `currentValueEur`: latest valuation converted to EUR.
 * - `investedEur`: sum of signed contribution EUR values on or before the
 *   latest valuation date (or `valuationDate` if no valuations exist), falling
 *   back to the earliest valuation's EUR value when no contributions exist.
 * - `expectedAnnualReturn`: real annualized return (XIRR with contributions,
 *   CAGR fallback without), compounded with FX expectation for non-EUR assets.
 *
 * @param product - Valuated product with valuations and contributions
 * @param valuationDate - Fallback cutoff date when no valuations are recorded
 * @returns Product enriched with EUR totals and expected annual return
 */
export async function enrichValuatedProduct(
  product: ValuatedProduct,
  valuationDate: Date,
): Promise<ProductWithValue> {
  const { valuations, contributions, currency } = product.valuated;
  const latest = getLatestValuation(valuations);
  const earliest = getEarliestValuation(valuations);
  const nativeReturn = computeValuatedRealAnnualReturn(
    valuations,
    contributions,
  );
  const cutoffDate = latest ? latest.date : valuationDate;

  const [currentValueEur, investedEur, fxGeomean] = await Promise.all([
    latest ? convertProductAmountToEur(latest.value, currency) : 0,
    contributions.length > 0
      ? sumValuatedContributionsEur(contributions, currency, cutoffDate)
      : earliest
        ? earliest.valueEur != null
          ? Promise.resolve(earliest.valueEur)
          : convertProductAmountToEur(earliest.value, currency)
        : 0,
    nativeReturn != null && currency.toUpperCase() !== 'EUR'
      ? getCurrencyExpectedReturnVsEur(currency)
      : null,
  ]);

  const expectedAnnualReturn =
    nativeReturn == null
      ? null
      : currency.toUpperCase() === 'EUR'
        ? nativeReturn
        : combineExpectedReturn(nativeReturn, fxGeomean);

  return {
    ...product,
    currentValue: currentValueEur,
    currentValueEur,
    investedEur,
    expectedAnnualReturn,
  };
}
