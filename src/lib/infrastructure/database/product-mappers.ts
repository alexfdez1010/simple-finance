/**
 * Mapping helpers between Prisma rows and domain product types.
 * @module infrastructure/database/product-mappers
 */

import type {
  CustomContribution,
  CustomProduct,
  ValuatedContribution,
  ValuatedProduct,
  ValuatedValuation,
} from '@/lib/domain/models/product.types';
import {
  sortValuatedContributions,
  sortValuations,
} from '@/lib/domain/services/valuated-product-calculator';

export type CustomDataRow = {
  id: string;
  annualReturnRate: number;
  reinvestInterest: boolean;
  currency: string;
  contributions: Array<{
    id: string;
    amount: number;
    amountEur: number | null;
    date: Date;
    note: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
};

/**
 * Maps a Prisma custom-data row into the domain CustomProduct['custom'] shape.
 * Contributions are sorted by date ascending so callers can rely on order.
 */
export function mapCustomData(custom: CustomDataRow): CustomProduct['custom'] {
  return {
    id: custom.id,
    annualReturnRate: custom.annualReturnRate,
    reinvestInterest: custom.reinvestInterest,
    currency: custom.currency,
    contributions: custom.contributions
      .map((c): CustomContribution => ({
        id: c.id,
        amount: c.amount,
        amountEur: c.amountEur,
        date: c.date,
        note: c.note,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      }))
      .sort((a, b) => a.date.getTime() - b.date.getTime()),
  };
}

export type ValuatedDataRow = {
  id: string;
  currency: string;
  valuations: Array<{
    id: string;
    value: number;
    valueEur: number | null;
    date: Date;
    note: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
  contributions: Array<{
    id: string;
    amount: number;
    amountEur: number | null;
    date: Date;
    note: string | null;
    createdAt: Date;
    updatedAt: Date;
  }>;
};

/**
 * Maps a Prisma valuated-data row into the domain ValuatedProduct['valuated'] shape.
 * Both valuations and contributions are sorted chronologically ascending.
 *
 * @param valuated - Prisma ValuatedProductData row with embedded valuations and contributions
 * @returns Domain valuated payload with chronologically sorted series
 */
export function mapValuatedData(
  valuated: ValuatedDataRow,
): ValuatedProduct['valuated'] {
  return {
    id: valuated.id,
    currency: valuated.currency,
    valuations: sortValuations(
      valuated.valuations.map((v): ValuatedValuation => ({
        id: v.id,
        value: v.value,
        valueEur: v.valueEur,
        date: v.date,
        note: v.note,
        createdAt: v.createdAt,
        updatedAt: v.updatedAt,
      })),
    ),
    contributions: sortValuatedContributions(
      valuated.contributions.map((c): ValuatedContribution => ({
        id: c.id,
        amount: c.amount,
        amountEur: c.amountEur,
        date: c.date,
        note: c.note,
        createdAt: c.createdAt,
        updatedAt: c.updatedAt,
      })),
    ),
  };
}
