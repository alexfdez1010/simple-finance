/**
 * Application service for valuated-product writes with frozen historical EUR values.
 * @module domain/services/valuated-product-write-service
 */

import type {
  AddValuationInput,
  CreateValuatedProductInput,
  UpdateValuationInput,
  ValuatedProduct,
  ValuatedValuation,
} from '@/lib/domain/models/product.types';
import {
  addValuation,
  findValuatedProductCurrency,
  findValuationCurrency,
  updateValuation,
} from '@/lib/infrastructure/database/valuation-repository';
import { createValuatedProduct } from '@/lib/infrastructure/database/product-repository';
import { convertProductAmountToEurAtDate } from './product-currency-converter';

type InitialValuation = CreateValuatedProductInput['initialValuation'];

export type CreateValuatedProductCommand = Omit<
  CreateValuatedProductInput,
  'initialValuation'
> & {
  initialValuation: Omit<InitialValuation, 'valueEur'>;
};
export type AddValuationCommand = Omit<AddValuationInput, 'valueEur'>;
export type UpdateValuationCommand = Omit<UpdateValuationInput, 'valueEur'>;

/** Validates that a valuation amount is a finite non-negative number. */
function assertNonNegativeValue(value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error('Valuation value cannot be negative');
  }
}

/**
 * Converts and creates a valuated product atomically from the caller's view.
 * The initial valuation stores both its native value and date-specific EUR value.
 *
 * @param input - Valuated product metadata and initial native-currency valuation
 * @returns Created valuated product
 */
export async function createValuatedProductWithEurBasis(
  input: CreateValuatedProductCommand,
): Promise<ValuatedProduct> {
  assertNonNegativeValue(input.initialValuation.value);
  const valueEur = await convertProductAmountToEurAtDate(
    input.initialValuation.value,
    input.currency,
    input.initialValuation.date,
  );
  return createValuatedProduct({
    ...input,
    initialValuation: { ...input.initialValuation, valueEur },
  });
}

/**
 * Adds a dated valuation after freezing its EUR equivalent at the valuation date.
 *
 * @param input - Valuation in the valuated product's currency
 * @returns Created valuation
 * @throws When the parent valuated product does not exist or value is negative
 */
export async function addValuationWithEurBasis(
  input: AddValuationCommand,
): Promise<ValuatedValuation> {
  assertNonNegativeValue(input.value);
  const currency = await findValuatedProductCurrency(
    input.valuatedProductDataId,
  );
  if (!currency) throw new Error('Valuated product not found');
  const valueEur = await convertProductAmountToEurAtDate(
    input.value,
    currency,
    input.date,
  );
  return addValuation({ ...input, valueEur });
}

/**
 * Updates an existing valuation and recalculates its frozen EUR equivalent
 * because its native value or effective date may have changed.
 *
 * @param input - Replacement valuation values
 * @returns Updated valuation
 * @throws When the valuation does not exist or value is negative
 */
export async function updateValuationWithEurBasis(
  input: UpdateValuationCommand,
): Promise<ValuatedValuation> {
  assertNonNegativeValue(input.value);
  const currency = await findValuationCurrency(input.id);
  if (!currency) throw new Error('Valuation not found');
  const valueEur = await convertProductAmountToEurAtDate(
    input.value,
    currency,
    input.date,
  );
  return updateValuation({ ...input, valueEur });
}
