/**
 * Server actions for managing dated signed contributions (deposits and
 * withdrawals) on valuated products.
 *
 * @module lib/actions/valuated-contribution-actions
 */

'use server';

import { revalidatePath } from 'next/cache';
import { requireAuthentication } from '@/lib/auth/auth-utils';
import { deleteValuatedContribution } from '@/lib/infrastructure/database/valuated-contribution-repository';
import {
  addValuatedContributionWithEurBasis,
  updateValuatedContributionWithEurBasis,
} from '@/lib/domain/services/valuated-contribution-write-service';
import {
  addValuatedContributionSchema,
  deleteValuatedContributionSchema,
  updateValuatedContributionSchema,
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

/** Rejects contribution dates beyond the end of the current local day. */
function assertNotFuture(date: Date): void {
  const endOfToday = new Date();
  endOfToday.setHours(23, 59, 59, 999);
  if (date.getTime() > endOfToday.getTime()) {
    throw new Error('Date cannot be in the future');
  }
}

/**
 * Adds a dated deposit (`amount > 0`) or withdrawal (`amount < 0`) to a
 * valuated product and freezes its EUR value on the contribution date.
 *
 * @param valuatedProductDataId - Parent valuated_product_data id
 * @param amount - Signed non-zero amount in the product's currency
 * @param date - Contribution date (cannot be in the future)
 * @param note - Optional descriptive note
 * @returns Success with created contribution id, or an error
 */
export async function addValuatedContributionAction(
  valuatedProductDataId: string,
  amount: number,
  date: Date,
  note?: string | null,
): Promise<ActionResult> {
  try {
    await requireAuthentication();
    const parsed = addValuatedContributionSchema.parse({
      valuatedProductDataId,
      amount,
      date,
      note: note ?? null,
    });
    assertNotFuture(parsed.date);
    const created = await addValuatedContributionWithEurBasis({
      valuatedProductDataId: parsed.valuatedProductDataId,
      amount: parsed.amount,
      date: parsed.date,
      note: parsed.note ?? null,
    });
    revalidatePath('/dashboard', 'layout');
    return { success: true, id: created.id };
  } catch (error) {
    return fail(error, 'Failed to add valuated contribution');
  }
}

/**
 * Updates an existing valuated-product contribution and recalculates its
 * frozen EUR value.
 *
 * @param id - Contribution id
 * @param amount - Replacement signed non-zero amount in the product's currency
 * @param date - Replacement contribution date (cannot be in the future)
 * @param note - Optional descriptive note
 * @returns Success with contribution id, or an error
 */
export async function updateValuatedContributionAction(
  id: string,
  amount: number,
  date: Date,
  note?: string | null,
): Promise<ActionResult> {
  try {
    await requireAuthentication();
    const parsed = updateValuatedContributionSchema.parse({
      id,
      amount,
      date,
      note: note ?? null,
    });
    assertNotFuture(parsed.date);
    await updateValuatedContributionWithEurBasis({
      id: parsed.id,
      amount: parsed.amount,
      date: parsed.date,
      note: parsed.note ?? null,
    });
    revalidatePath('/dashboard', 'layout');
    return { success: true, id: parsed.id };
  } catch (error) {
    return fail(error, 'Failed to update valuated contribution');
  }
}

/**
 * Permanently deletes a valuated-product contribution by id.
 *
 * @param id - Contribution id
 * @returns Success flag or an error
 */
export async function deleteValuatedContributionAction(
  id: string,
): Promise<ActionResult> {
  try {
    await requireAuthentication();
    const parsed = deleteValuatedContributionSchema.parse({ id });
    await deleteValuatedContribution(parsed.id);
    revalidatePath('/dashboard', 'layout');
    return { success: true };
  } catch (error) {
    return fail(error, 'Failed to delete valuated contribution');
  }
}
