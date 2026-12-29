/** Metric definitions displayed in a product card. */

import { DetailItem } from '@/components/products/detail-item';
import { calculateNetInvestedFromContributions } from '@/lib/domain/services/custom-product-calculator';
import {
  calculateValuatedNetInvested,
  getEarliestValuation,
} from '@/lib/domain/services/valuated-product-calculator';
import {
  formatInCurrency,
  type DisplayCurrency,
} from '@/lib/utils/format-currency';
import type { FinancialProduct } from '@/lib/domain/models/product.types';

interface ProductDetailsProps {
  product: FinancialProduct;
  currentValue: number;
  expectedAnnualReturn?: number | null;
  formatCurrency: (value: number) => string;
}

/** Formats a percentage with an explicit positive sign. */
function formatPercentage(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

/** Returns the semantic color for an optional return value. */
function getReturnTone(value?: number | null): string | undefined {
  if (value == null) return undefined;
  return value >= 0 ? 'text-gain' : 'text-loss';
}

/**
 * Renders type-specific product metrics as a definition list.
 *
 * @param props - Product, price, expected return, and currency formatter.
 * @returns Four compact metric definitions.
 */
export function ProductDetails({
  product,
  currentValue,
  expectedAnnualReturn,
  formatCurrency,
}: ProductDetailsProps) {
  const expectedReturn =
    expectedAnnualReturn == null
      ? '—'
      : formatPercentage(expectedAnnualReturn * 100);

  if (product.type === 'YAHOO_FINANCE') {
    return (
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 @md:grid-cols-4 @5xl:grid-cols-2">
        <DetailItem label="Quantity" value={String(product.quantity)} />
        <DetailItem
          label="Current price"
          value={formatCurrency(currentValue)}
        />
        <DetailItem
          label="Avg. purchase"
          value={formatCurrency(product.yahoo.purchasePrice)}
        />
        <DetailItem
          label="Expected return"
          value={expectedReturn}
          className={getReturnTone(expectedAnnualReturn)}
        />
      </dl>
    );
  }

  if (product.type === 'VALUATED') {
    const earliest = getEarliestValuation(product.valuated.valuations);
    const hasContributions = product.valuated.contributions.length > 0;
    const netInvested = hasContributions
      ? calculateValuatedNetInvested(product.valuated.contributions)
      : (earliest?.value ?? null);
    const valuatedReturn =
      expectedAnnualReturn == null
        ? 'Need 2+ valuations'
        : formatPercentage(expectedAnnualReturn * 100);
    return (
      <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 @md:grid-cols-4 @5xl:grid-cols-2">
        <DetailItem
          label="Net invested"
          value={
            netInvested == null
              ? '—'
              : formatInCurrency(
                  netInvested,
                  product.valuated.currency as DisplayCurrency,
                  1,
                )
          }
        />
        <DetailItem
          label={hasContributions ? 'Annual return' : 'Implied CAGR'}
          value={valuatedReturn}
          className={getReturnTone(expectedAnnualReturn)}
        />
        <DetailItem
          label="Valuations"
          value={String(product.valuated.valuations.length)}
        />
        <DetailItem label="Currency" value={product.valuated.currency} />
      </dl>
    );
  }

  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-2.5 @md:grid-cols-4 @5xl:grid-cols-2">
      <DetailItem
        label="Annual rate"
        value={formatPercentage(product.custom.annualReturnRate * 100)}
      />
      <DetailItem
        label="Expected return"
        value={expectedReturn}
        className={getReturnTone(expectedAnnualReturn)}
      />
      <DetailItem
        label="Net investment"
        value={formatInCurrency(
          calculateNetInvestedFromContributions(product.custom.contributions),
          product.custom.currency as DisplayCurrency,
          1,
        )}
      />
      <DetailItem label="Currency" value={product.custom.currency} />
    </dl>
  );
}
