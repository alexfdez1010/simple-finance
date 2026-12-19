/**
 * Repository for valuated-product contribution data access.
 * Each contribution records a signed deposit (> 0) or withdrawal (< 0) in the
 * product's currency on a specific date along with its frozen EUR value.
 *
 * @module infrastructure/database/valuated-contribution-repository
 */

import { prisma } from './prisma-client';
import type {
  AddValuatedContributionInput,
  UpdateValuatedContributionInput,
  ValuatedContribution,
} from '@/lib/domain/models/product.types';

/**
 * Maps a Prisma row into the domain ValuatedContribution shape.
 *
 * @param row - Prisma ValuatedProductContribution row
 * @returns Domain ValuatedContribution object
 */
function mapRow(row: {
  id: string;
  amount: number;
  amountEur: number | null;
  date: Date;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ValuatedContribution {
  return {
    id: row.id,
    amount: row.amount,
    amountEur: row.amountEur,
    date: row.date,
    note: row.note,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Adds a signed deposit or withdrawal to a valuated product.
 *
 * @param input - Contribution data including frozen EUR value
 * @returns Created contribution
 */
export async function addValuatedContribution(
  input: AddValuatedContributionInput,
): Promise<ValuatedContribution> {
  const created = await prisma.valuatedProductContribution.create({
    data: {
      valuatedProductDataId: input.valuatedProductDataId,
      amount: input.amount,
      amountEur: input.amountEur,
      date: input.date,
      note: input.note?.trim() || null,
    },
  });
  return mapRow(created);
}

/**
 * Updates an existing valuated-product contribution.
 *
 * @param input - Replacement contribution data including frozen EUR value
 * @returns Updated contribution
 */
export async function updateValuatedContribution(
  input: UpdateValuatedContributionInput,
): Promise<ValuatedContribution> {
  const updated = await prisma.valuatedProductContribution.update({
    where: { id: input.id },
    data: {
      amount: input.amount,
      amountEur: input.amountEur,
      date: input.date,
      note: input.note?.trim() || null,
    },
  });
  return mapRow(updated);
}

/**
 * Permanently deletes a valuated-product contribution by id.
 *
 * @param id - Contribution id
 */
export async function deleteValuatedContribution(id: string): Promise<void> {
  await prisma.valuatedProductContribution.delete({ where: { id } });
}

/**
 * Finds the parent currency for an existing valuated-product contribution.
 *
 * @param id - Contribution id
 * @returns Currency code, or null when the contribution does not exist
 */
export async function findValuatedContributionCurrency(
  id: string,
): Promise<string | null> {
  const row = await prisma.valuatedProductContribution.findUnique({
    where: { id },
    select: { valuatedProduct: { select: { currency: true } } },
  });
  return row?.valuatedProduct.currency ?? null;
}
