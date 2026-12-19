/** Write-side contracts for financial products and contributions. */

import type { AssetCategory } from './asset-category';

/** Input for creating a Yahoo Finance product. */
export interface CreateYahooFinanceProductInput {
  name: string;
  symbol: string;
  quantity: number;
  purchasePrice: number;
  purchaseDate: Date;
  assetCategory: AssetCategory;
  daysToLiquidity: number;
}

/** Input for creating a custom product with a frozen first EUR movement. */
export interface CreateCustomProductInput {
  name: string;
  annualReturnRate: number;
  /** Omitted on creation means true; omitted on update preserves the saved choice. */
  reinvestInterest?: boolean;
  currency: string;
  assetCategory: AssetCategory;
  daysToLiquidity: number;
  firstMovement: {
    amount: number;
    amountEur: number;
    date: Date;
    note?: string | null;
  };
}

/** Input for updating product quantity. */
export interface UpdateProductQuantityInput {
  productId: string;
  quantity: number;
}

/** Input for updating a Yahoo Finance product. */
export interface UpdateYahooFinanceProductInput {
  productId: string;
  name: string;
  quantity: number;
  purchasePrice: number;
  purchaseDate: Date;
  assetCategory: AssetCategory;
  daysToLiquidity: number;
}

/** Input for updating custom-product metadata, excluding its fixed currency. */
export interface UpdateCustomProductInput {
  productId: string;
  name: string;
  annualReturnRate: number;
  /** Omitted on creation means true; omitted on update preserves the saved choice. */
  reinvestInterest?: boolean;
  assetCategory: AssetCategory;
  daysToLiquidity: number;
}

/** Persistence input for a contribution with its immutable EUR basis. */
export interface AddContributionInput {
  customProductDataId: string;
  amount: number;
  amountEur: number;
  date: Date;
  note?: string | null;
}

/** Persistence input for replacing a contribution and its EUR basis. */
export interface UpdateContributionInput {
  id: string;
  amount: number;
  amountEur: number;
  date: Date;
  note?: string | null;
}

/** Input for creating a valuated product with its initial dated valuation. */
export interface CreateValuatedProductInput {
  name: string;
  currency: string;
  assetCategory: AssetCategory;
  daysToLiquidity: number;
  initialValuation: {
    value: number;
    valueEur: number;
    date: Date;
    note?: string | null;
  };
}

/** Input for updating valuated-product metadata, excluding its fixed currency. */
export interface UpdateValuatedProductInput {
  productId: string;
  name: string;
  assetCategory: AssetCategory;
  daysToLiquidity: number;
}

/** Persistence input for adding a valuation with its frozen EUR equivalent. */
export interface AddValuationInput {
  valuatedProductDataId: string;
  value: number;
  valueEur: number;
  date: Date;
  note?: string | null;
}

/** Persistence input for updating an existing valuation and its EUR equivalent. */
export interface UpdateValuationInput {
  id: string;
  value: number;
  valueEur: number;
  date: Date;
  note?: string | null;
}

/** Persistence input for adding a signed contribution to a valuated product. */
export interface AddValuatedContributionInput {
  valuatedProductDataId: string;
  amount: number;
  amountEur: number;
  date: Date;
  note?: string | null;
}

/** Persistence input for updating a valuated-product contribution and its EUR basis. */
export interface UpdateValuatedContributionInput {
  id: string;
  amount: number;
  amountEur: number;
  date: Date;
  note?: string | null;
}
