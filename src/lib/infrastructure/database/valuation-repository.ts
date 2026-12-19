/**
 * Repository for valuated-product valuation data access.
 * Each valuation records the total asset value in the product's currency
 * at a specific date along with its frozen EUR equivalent.
 * @module infrastructure/database/valuation-repository
 */

import { prisma } from './prisma-client';
import type {
  AddValuationInput,
  UpdateValuationInput,
  ValuatedValuation,
} from '@/lib/domain/models/product.types';

/**
 * Maps a Prisma row into the domain ValuatedValuation shape.
 *
 * @param row - Prisma ValuatedProductValuation row
 * @returns Domain ValuatedValuation object
 */
function mapRow(row: {
  id: string;
  value: number;
  valueEur: number | null;
  date: Date;
  note: string | null;
  createdAt: Date;
  updatedAt: Date;
}): ValuatedValuation {
  return {
    id: row.id,
    value: row.value,
    valueEur: row.valueEur,
    date: row.date,
    note: row.note,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

/**
 * Adds a dated valuation to a valuated product.
 *
 * @param input - Valuation data including frozen EUR equivalent
 * @returns Created valuation
 */
export async function addValuation(
  input: AddValuationInput,
): Promise<ValuatedValuation> {
  const created = await prisma.valuatedProductValuation.create({
    data: {
      valuatedProductDataId: input.valuatedProductDataId,
      value: input.value,
      valueEur: input.valueEur,
      date: input.date,
      note: input.note?.trim() || null,
    },
  });
  return mapRow(created);
}

/**
 * Updates an existing valuation.
 *
 * @param input - Replacement valuation data including frozen EUR equivalent
 * @returns Updated valuation
 */
export async function updateValuation(
  input: UpdateValuationInput,
): Promise<ValuatedValuation> {
  const updated = await prisma.valuatedProductValuation.update({
    where: { id: input.id },
    data: {
      value: input.value,
      valueEur: input.valueEur,
      date: input.date,
      note: input.note?.trim() || null,
    },
  });
  return mapRow(updated);
}

/**
 * Permanently deletes a valuation by id.
 *
 * @param id - Valuation id
 */
export async function deleteValuation(id: string): Promise<void> {
  await prisma.valuatedProductValuation.delete({ where: { id } });
}

/**
 * Finds the immutable currency of a valuated product data row.
 *
 * @param valuatedProductDataId - Valuated product data id
 * @returns Currency code, or null when not found
 */
export async function findValuatedProductCurrency(
  valuatedProductDataId: string,
): Promise<string | null> {
  const row = await prisma.valuatedProductData.findUnique({
    where: { id: valuatedProductDataId },
    select: { currency: true },
  });
  return row?.currency ?? null;
}

/**
 * Finds the parent currency for an existing valuation.
 *
 * @param id - Valuation id
 * @returns Currency code, or null when the valuation does not exist
 */
export async function findValuationCurrency(
  id: string,
): Promise<string | null> {
  const row = await prisma.valuatedProductValuation.findUnique({
    where: { id },
    select: { valuatedProduct: { select: { currency: true } } },
  });
  return row?.valuatedProduct.currency ?? null;
}
