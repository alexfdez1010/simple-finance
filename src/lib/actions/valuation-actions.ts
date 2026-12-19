/**
 * Server actions for managing dated valuations on valuated products.
 * @module lib/actions/valuation-actions
 */

'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthentication } from '@/lib/auth/auth-utils';
import { deleteValuation } from '@/lib/infrastructure/database/valuation-repository';
import {
  addValuationWithEurBasis,
  updateValuationWithEurBasis,
} from '@/lib/domain/services/valuated-product-write-service';
import {
  addValuationSchema,
  deleteValuationSchema,
  updateValuationSchema,
} from '@/lib/validation/product-schemas';

type ActionResult = { success: boolean; error?: string; id?: string };

/** Logs and normalizes an unexpected server action failure. */
function fail(error: unknown, fallback: string): ActionResult {
  console.error(`${fallback}:`, error);
  return {
    success: false,
    error: error instanceof Error ? error.message : fallback,
  };
}

/** Rejects valuation dates beyond the end of the current local day. */
function assertNotFuture(date: Date): void {
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  if (date.getTime() > endOfToday.getTime()) {
    throw new Error('Date cannot be in the future');
  }
}

/**
 * Adds a dated valuation to a valuated product.
 *
 * @param valuatedProductDataId - Parent valuated_product_data id
 * @param value - Total asset value in the product's currency (>= 0)
 * @param date - Valuation date (cannot be in the future)
 * @param note - Optional descriptive note
 * @returns Success with created valuation id, or an error
 */
export async function addValuationAction(
  valuatedProductDataId: string,
  value: number,
  date: Date,
  note?: string | null,
): Promise<ActionResult> {
  try {
    await requireAuthentication();
    const parsed = addValuationSchema.parse({
      valuatedProductDataId,
      value,
      date,
      note: note ?? null,
    });
    assertNotFuture(parsed.date);
    const created = await addValuationWithEurBasis({
      valuatedProductDataId: parsed.valuatedProductDataId,
      value: parsed.value,
      date: parsed.date,
      note: parsed.note ?? null,
    });
    revalidatePath('/dashboard', 'layout');
    return { success: true, id: created.id };
  } catch (error) {
    return fail(error, 'Failed to add valuation');
  }
}

/**
 * Updates an existing dated valuation and recomputes its frozen EUR equivalent.
 *
 * @param id - Valuation id
 * @param value - Replacement total asset value (>= 0)
 * @param date - Replacement valuation date (cannot be in the future)
 * @param note - Optional descriptive note
 * @returns Success with valuation id, or an error
 */
export async function updateValuationAction(
  id: string,
  value: number,
  date: Date,
  note?: string | null,
): Promise<ActionResult> {
  try {
    await requireAuthentication();
    const parsed = updateValuationSchema.parse({
      id,
      value,
      date,
      note: note ?? null,
    });
    assertNotFuture(parsed.date);
    await updateValuationWithEurBasis({
      id: parsed.id,
      value: parsed.value,
      date: parsed.date,
      note: parsed.note ?? null,
    });
    revalidatePath('/dashboard', 'layout');
    return { success: true, id: parsed.id };
  } catch (error) {
    return fail(error, 'Failed to update valuation');
  }
}

/**
 * Permanently deletes a dated valuation by id.
 *
 * @param id - Valuation id
 * @returns Success flag or an error
 */
export async function deleteValuationAction(id: string): Promise<ActionResult> {
  try {
    await requireAuthentication();
    const parsed = deleteValuationSchema.parse({ id });
    await deleteValuation(parsed.id);
    revalidatePath('/dashboard', 'layout');
    return { success: true };
  } catch (error) {
    return fail(error, 'Failed to delete valuation');
  }
}
