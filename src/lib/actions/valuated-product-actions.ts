/**
 * Server actions for creating and updating valuated financial products.
 * @module lib/actions/valuated-product-actions
 */

'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthentication } from '@/lib/auth/auth-utils';
import {
  DEFAULT_ASSET_CATEGORY,
  type AssetCategory,
} from '@/lib/domain/models/asset-category';
import { createValuatedProductWithEurBasis } from '@/lib/domain/services/valuated-product-write-service';
import { updateValuatedProduct } from '@/lib/infrastructure/database/product-repository';
import {
  createValuatedProductSchema,
  updateValuatedProductSchema,
} from '@/lib/validation/product-schemas';

const DEFAULT_CURRENCY = 'EUR';
const DEFAULT_DAYS_TO_LIQUIDITY = 0;

/** Rejects valuation dates beyond the end of the current local day. */
function assertNotFuture(date: Date): void {
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  if (date.getTime() > endOfToday.getTime()) {
    throw new Error('Date cannot be in the future');
  }
}

/**
 * Creates a valuated product and freezes its initial valuation's EUR value.
 *
 * @param name - Product name
 * @param initialValue - Initial total asset value in product currency (>= 0)
 * @param initialDate - Effective date of the initial valuation
 * @param currency - Immutable product currency (defaults to EUR)
 * @param note - Optional note for the initial valuation
 * @param assetCategory - Asset class for allocation reporting
 * @param daysToLiquidity - Days needed to convert to cash
 * @returns Created product id or a user-facing error
 */
export async function createValuatedProductAction(
  name: string,
  initialValue: number,
  initialDate: Date,
  currency: string = DEFAULT_CURRENCY,
  note?: string | null,
  assetCategory: AssetCategory = DEFAULT_ASSET_CATEGORY,
  daysToLiquidity: number = DEFAULT_DAYS_TO_LIQUIDITY,
): Promise<{ success: boolean; error?: string; productId?: string }> {
  try {
    await requireAuthentication();
    const parsed = createValuatedProductSchema.parse({
      name: name.trim(),
      currency: currency || DEFAULT_CURRENCY,
      initialValue,
      initialDate,
      note: note ?? null,
      assetCategory,
      daysToLiquidity,
    });
    assertNotFuture(parsed.initialDate);
    const product = await createValuatedProductWithEurBasis({
      name: parsed.name,
      currency: parsed.currency,
      assetCategory: parsed.assetCategory as AssetCategory,
      daysToLiquidity: parsed.daysToLiquidity,
      initialValuation: {
        value: parsed.initialValue,
        date: parsed.initialDate,
        note: parsed.note ?? null,
      },
    });
    revalidatePath('/dashboard', 'layout');
    return { success: true, productId: product.id };
  } catch (error) {
    console.error('Failed to create valuated product:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to create product',
    };
  }
}

/**
 * Updates valuated-product metadata without changing its currency or valuations.
 *
 * @param productId - Product id
 * @param name - Updated product name
 * @param assetCategory - Updated asset class
 * @param daysToLiquidity - Updated liquidity horizon
 * @returns Success flag or a user-facing error
 */
export async function updateValuatedProductAction(
  productId: string,
  name: string,
  assetCategory: AssetCategory = DEFAULT_ASSET_CATEGORY,
  daysToLiquidity: number = DEFAULT_DAYS_TO_LIQUIDITY,
): Promise<{ success: boolean; error?: string }> {
  try {
    await requireAuthentication();
    const parsed = updateValuatedProductSchema.parse({
      productId,
      name: name.trim(),
      assetCategory,
      daysToLiquidity,
    });
    await updateValuatedProduct({
      productId: parsed.productId,
      name: parsed.name,
      assetCategory: parsed.assetCategory as AssetCategory,
      daysToLiquidity: parsed.daysToLiquidity,
    });
    revalidatePath('/dashboard', 'layout');
    return { success: true };
  } catch (error) {
    console.error('Failed to update valuated product:', error);
    return {
      success: false,
      error:
        error instanceof Error ? error.message : 'Failed to update product',
    };
  }
}
