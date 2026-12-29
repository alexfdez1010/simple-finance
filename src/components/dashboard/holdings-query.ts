import type {
  ProductType,
  ProductWithValue,
} from '@/lib/domain/models/product.types';

export type HoldingsSort = 'value' | 'gain' | 'name';
export type HoldingsTypeFilter = 'ALL' | ProductType;

/**
 * Filters holdings by type, name, ticker, or native currency, then sorts a new array.
 * @param products - Readonly enriched holdings; never mutated.
 * @param query - Case-insensitive substring; blank or whitespace matches all.
 * @param sort - Value and absolute EUR gain descend; names ascend.
 * @param typeFilter - Optional asset type filter (defaults to ALL).
 * @returns Matching holdings in the requested order, without side effects.
 */
export function queryHoldings(
  products: readonly ProductWithValue[],
  query: string,
  sort: HoldingsSort,
  typeFilter: HoldingsTypeFilter = 'ALL',
): ProductWithValue[] {
  const search = query.trim().toLowerCase();
  return products
    .filter((product) => {
      if (typeFilter !== 'ALL' && product.type !== typeFilter) return false;
      const identifier =
        product.type === 'YAHOO_FINANCE'
          ? product.yahoo.symbol
          : product.type === 'CUSTOM'
            ? product.custom.currency
            : `${product.valuated.currency} valuated`;
      return `${product.name} ${identifier}`.toLowerCase().includes(search);
    })
    .sort((a, b) => {
      if (sort === 'name') return a.name.localeCompare(b.name);
      if (sort === 'gain') {
        return (
          b.currentValueEur -
          b.investedEur -
          (a.currentValueEur - a.investedEur)
        );
      }
      return b.currentValueEur - a.currentValueEur;
    });
}

/**
 * Calculates a holding's weight in the complete portfolio, independent of active filters.
 * @param valueEur - Current EUR value of one holding.
 * @param holdings - Every portfolio holding, including those hidden by search.
 * @returns A 0–100 percentage, or null when signed or zero totals make shares meaningless.
 */
export function portfolioShare(
  valueEur: number,
  holdings: readonly Pick<ProductWithValue, 'currentValueEur'>[],
): number | null {
  if (holdings.some((holding) => !(holding.currentValueEur >= 0))) return null;
  const total = holdings.reduce(
    (sum, holding) => sum + holding.currentValueEur,
    0,
  );
  return total > 0 ? (valueEur / total) * 100 : null;
}
