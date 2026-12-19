/**
 * Application service for valuated-product contribution writes with frozen
 * historical EUR cost basis.
 *
 * @module domain/services/valuated-contribution-write-service
 */

import type {
  AddValuatedContributionInput,
  UpdateValuatedContributionInput,
  ValuatedContribution,
} from '@/lib/domain/models/product.types';
import { findValuatedProductCurrency } from '@/lib/infrastructure/database/valuation-repository';
import {
  addValuatedContribution,
  findValuatedContributionCurrency,
  updateValuatedContribution,
} from '@/lib/infrastructure/database/valuated-contribution-repository';
import { convertProductAmountToEurAtDate } from './product-currency-converter';

export type AddValuatedContributionCommand = Omit<
  AddValuatedContributionInput,
  'amountEur'
>;
export type UpdateValuatedContributionCommand = Omit<
  UpdateValuatedContributionInput,
  'amountEur'
>;

/** Validates that a contribution amount is a finite non-zero number. */
function assertNonZeroAmount(amount: number): void {
  if (!Number.isFinite(amount) || amount === 0) {
    throw new Error('Contribution amount must be a non-zero number');
  }
}

/**
 * Adds a dated signed contribution (deposit > 0 or withdrawal < 0) to a
 * valuated product after freezing its EUR value on the contribution date.
 *
 * @param input - Signed contribution in the parent product's currency
 * @returns Created contribution
 * @throws When the amount is invalid or the parent valuated product is missing
 */
export async function addValuatedContributionWithEurBasis(
  input: AddValuatedContributionCommand,
): Promise<ValuatedContribution> {
  assertNonZeroAmount(input.amount);
  const currency = await findValuatedProductCurrency(
    input.valuatedProductDataId,
  );
  if (!currency) throw new Error('Valuated product not found');
  const amountEur = await convertProductAmountToEurAtDate(
    input.amount,
    currency,
    input.date,
  );
  return addValuatedContribution({ ...input, amountEur });
}

/**
 * Updates an existing valuated-product contribution and recalculates its
 * frozen EUR value because its signed amount or date may have changed.
 *
 * @param input - Replacement contribution values
 * @returns Updated contribution
 * @throws When the amount is invalid or the contribution is missing
 */
export async function updateValuatedContributionWithEurBasis(
  input: UpdateValuatedContributionCommand,
): Promise<ValuatedContribution> {
  assertNonZeroAmount(input.amount);
  const currency = await findValuatedContributionCurrency(input.id);
  if (!currency) throw new Error('Contribution not found');
  const amountEur = await convertProductAmountToEurAtDate(
    input.amount,
    currency,
    input.date,
  );
  return updateValuatedContribution({ ...input, amountEur });
}
