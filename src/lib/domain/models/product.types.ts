/**
 * Domain types for financial products
 * @module domain/models/product.types
 */

import type { AssetCategory } from './asset-category';

export type {
  AddContributionInput,
  AddValuatedContributionInput,
  AddValuationInput,
  CreateCustomProductInput,
  CreateValuatedProductInput,
  CreateYahooFinanceProductInput,
  UpdateContributionInput,
  UpdateCustomProductInput,
  UpdateProductQuantityInput,
  UpdateValuatedContributionInput,
  UpdateValuatedProductInput,
  UpdateValuationInput,
  UpdateYahooFinanceProductInput,
} from './product-input.types';

export type {
  DailyPortfolioValue,
  Portfolio,
  PortfolioStatistics,
  ProductSnapshot,
} from './portfolio.types';

/** Product type enumeration */
export type ProductType = 'YAHOO_FINANCE' | 'CUSTOM' | 'VALUATED';

/** Base financial product interface */
export interface BaseProduct {
  id: string;
  type: ProductType;
  assetCategory: AssetCategory;
  /** Days needed to convert this asset to cash (liquidity horizon). */
  daysToLiquidity: number;
  name: string;
  quantity: number;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Yahoo Finance product with symbol tracking
 */
export interface YahooFinanceProduct extends BaseProduct {
  type: 'YAHOO_FINANCE';
  yahoo: {
    id: string;
    symbol: string;
    purchasePrice: number; // Purchase price per share in EUR
    purchaseDate: Date; // Date of purchase
  };
}

/**
 * Single deposit (positive) or withdrawal (negative) on a custom product.
 * `amount` is stored in the parent product's currency. `amountEur` is the
 * signed value frozen at the movement date and is nullable only while a
 * legacy row awaits its idempotent backfill.
 */
export interface CustomContribution {
  id: string;
  amount: number;
  amountEur: number | null;
  date: Date;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Custom product with fixed annual return rate.
 * Value sums simple or compound growth (according to reinvestInterest) of every
 * contribution from its own date. The product's `currency` is the
 * single source of truth for every contribution amount — currency is
 * set on creation and treated as immutable thereafter so existing
 * amounts cannot be silently reinterpreted.
 */
export interface CustomProduct extends BaseProduct {
  type: 'CUSTOM';
  custom: {
    id: string;
    annualReturnRate: number;
    reinvestInterest: boolean;
    currency: string; // 'EUR' | 'USD' | 'BTC' | 'ETH' | 'XAUT'
    contributions: CustomContribution[];
  };
}

/**
 * Single dated valuation recorded for a valuated product.
 * `value` is the total asset value in the product's currency (>= 0).
 * `valueEur` freezes its EUR equivalent at `date` (nullable for fallback).
 */
export interface ValuatedValuation {
  id: string;
  value: number;
  valueEur: number | null;
  date: Date;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Single dated deposit (positive) or withdrawal (negative) on a valuated product.
 * `amount` is stored in the parent product's currency; `amountEur` freezes its
 * EUR value on `date` using historical FX rates (nullable for fallback).
 */
export interface ValuatedContribution {
  id: string;
  amount: number;
  amountEur: number | null;
  date: Date;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * Valuated product whose value is recorded at discrete dates rather than
 * fetched from a market feed. Real return is computed via XIRR over dated
 * contributions and latest valuation (falling back to CAGR without contributions).
 * `currency` is locked at creation just like CustomProduct.
 */
export interface ValuatedProduct extends BaseProduct {
  type: 'VALUATED';
  valuated: {
    id: string;
    currency: string; // 'EUR' | 'USD' | 'BTC' | 'ETH' | 'XAUT'
    valuations: ValuatedValuation[];
    contributions: ValuatedContribution[];
  };
}

/**
 * Union type for all product types
 */
export type FinancialProduct =
  YahooFinanceProduct | CustomProduct | ValuatedProduct;

/**
 * Product enriched with per-product totals in EUR. The dashboard, cron
 * snapshot, and aggregations all consume this enriched shape so they do
 * not need to perform per-currency conversion themselves. Per-product
 * native currency is preserved on the underlying CustomProduct and only
 * matters when adding or removing contributions inside the edit dialog.
 *
 * - `currentValue`: per-unit value (Yahoo: live price in EUR; Custom: total
 *   EUR value of all contributions).
 * - `currentValueEur`: total current value in EUR (Yahoo: price·quantity;
 *   Custom: all contributions grown under the chosen interest policy).
 * - `investedEur`: EUR basis used for return calculations. Yahoo products
 *   use purchasePrice·quantity. Custom products sum the signed EUR value
 *   frozen on every contribution date, including later deposits/withdrawals.
 * - `expectedAnnualReturn`: forward-looking annualised return as a decimal
 *   (0.07 = 7%). For Yahoo products this is the geometric mean of the last
 *   five years of monthly closes; for custom products it is the contractual
 *   `annualReturnRate` compounded with the 5-year geometric-mean appreciation
 *   of the product currency against EUR (see `custom-expected-return`).
 *   `null` when unknown (e.g. Yahoo lookup failed or the series is too thin).
 */
export type ProductWithValue = FinancialProduct & {
  currentValue: number;
  currentValueEur: number;
  investedEur: number;
  expectedAnnualReturn: number | null;
  simpleInterest?: import('./runway.types').RunwayHolding['simpleInterest'];
};
