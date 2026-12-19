/**
 * Zod validation schemas for product API requests
 * @module validation/product-schemas
 */

import { z } from 'zod';
import { ASSET_CATEGORIES } from '@/lib/domain/models/asset-category';

const assetCategorySchema = z.enum(
  ASSET_CATEGORIES as unknown as [string, ...string[]],
);

/**
 * Schema for creating a Yahoo Finance product
 */
export const createYahooFinanceProductSchema = z.object({
  portfolioId: z.string().min(1, 'Portfolio ID is required'),
  name: z.string().min(1, 'Name is required').max(200, 'Name too long'),
  symbol: z.string().min(1, 'Symbol is required').max(10, 'Symbol too long'),
  quantity: z.number().positive('Quantity must be positive'),
  assetCategory: assetCategorySchema,
  daysToLiquidity: z
    .number()
    .int('Days must be a whole number')
    .min(0, 'Days cannot be negative'),
});

/**
 * Schema for creating a custom product. The first movement (amount + date)
 * is stored as a contribution in the chosen currency.
 */
export const createCustomProductSchema = z.object({
  portfolioId: z.string().min(1, 'Portfolio ID is required'),
  name: z.string().min(1, 'Name is required').max(200, 'Name too long'),
  annualReturnRate: z.number().min(-1, 'Return rate cannot be less than -100%'),
  reinvestInterest: z.boolean().default(true),
  firstMovementAmount: z.number().min(0, 'First movement cannot be negative'),
  firstMovementDate: z.coerce.date(),
  assetCategory: assetCategorySchema,
  daysToLiquidity: z
    .number()
    .int('Days must be a whole number')
    .min(0, 'Days cannot be negative'),
});

const currencySchema = z.enum(['EUR', 'USD', 'BTC', 'ETH', 'XAUT']);

/** Schema for creating a valuated product with its initial dated valuation. */
export const createValuatedProductSchema = z.object({
  name: z.string().min(1, 'Name is required').max(200, 'Name too long'),
  currency: currencySchema.default('EUR'),
  initialValue: z.number().min(0, 'Initial value cannot be negative'),
  initialDate: z.coerce.date(),
  note: z.string().max(500, 'Note too long').nullable().optional(),
  assetCategory: assetCategorySchema,
  daysToLiquidity: z
    .number()
    .int('Days must be a whole number')
    .min(0, 'Days cannot be negative'),
});

/** Schema for updating valuated product metadata. */
export const updateValuatedProductSchema = z.object({
  productId: z.string().min(1, 'Product ID is required'),
  name: z.string().min(1, 'Name is required').max(200, 'Name too long'),
  assetCategory: assetCategorySchema,
  daysToLiquidity: z
    .number()
    .int('Days must be a whole number')
    .min(0, 'Days cannot be negative'),
});

/** Schema for adding a dated valuation to a valuated product. */
export const addValuationSchema = z.object({
  valuatedProductDataId: z.string().min(1, 'Valuated product ID is required'),
  value: z.number().min(0, 'Value cannot be negative'),
  date: z.coerce.date(),
  note: z.string().max(500, 'Note too long').nullable().optional(),
});

/** Schema for updating an existing valuation. */
export const updateValuationSchema = z.object({
  id: z.string().min(1, 'Valuation ID is required'),
  value: z.number().min(0, 'Value cannot be negative'),
  date: z.coerce.date(),
  note: z.string().max(500, 'Note too long').nullable().optional(),
});

/** Schema for deleting a valuation by id. */
export const deleteValuationSchema = z.object({
  id: z.string().min(1, 'Valuation ID is required'),
});

const signedNonZeroAmountSchema = z
  .number()
  .refine((v) => Number.isFinite(v), 'Amount must be a finite number')
  .refine((v) => v !== 0, 'Amount must be non-zero');

/** Schema for adding a signed contribution (deposit or withdrawal) to a valuated product. */
export const addValuatedContributionSchema = z.object({
  valuatedProductDataId: z.string().min(1, 'Valuated product ID is required'),
  amount: signedNonZeroAmountSchema,
  date: z.coerce.date(),
  note: z.string().max(500, 'Note too long').nullable().optional(),
});

/** Schema for updating an existing valuated-product contribution. */
export const updateValuatedContributionSchema = z.object({
  id: z.string().min(1, 'Contribution ID is required'),
  amount: signedNonZeroAmountSchema,
  date: z.coerce.date(),
  note: z.string().max(500, 'Note too long').nullable().optional(),
});

/** Schema for deleting a valuated-product contribution by id. */
export const deleteValuatedContributionSchema = z.object({
  id: z.string().min(1, 'Contribution ID is required'),
});

/**
 * Schema for updating product quantity
 */
export const updateProductQuantitySchema = z.object({
  quantity: z.number().positive('Quantity must be positive'),
});

/**
 * Schema for product ID parameter
 */
export const productIdSchema = z.string().min(1, 'Product ID is required');

/**
 * Type inference from schemas
 */
export type CreateYahooFinanceProductDTO = z.infer<
  typeof createYahooFinanceProductSchema
>;
export type CreateCustomProductDTO = z.infer<typeof createCustomProductSchema>;
export type CreateValuatedProductDTO = z.infer<
  typeof createValuatedProductSchema
>;
export type UpdateValuatedProductDTO = z.infer<
  typeof updateValuatedProductSchema
>;
export type AddValuationDTO = z.infer<typeof addValuationSchema>;
export type UpdateValuationDTO = z.infer<typeof updateValuationSchema>;
export type AddValuatedContributionDTO = z.infer<
  typeof addValuatedContributionSchema
>;
export type UpdateValuatedContributionDTO = z.infer<
  typeof updateValuatedContributionSchema
>;
export type UpdateProductQuantityDTO = z.infer<
  typeof updateProductQuantitySchema
>;
