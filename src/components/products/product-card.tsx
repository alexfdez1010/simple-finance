/**
 * Product card. All amounts render in the user-selected display currency
 * (the dashboard global selector); per-product currency only matters when
 * adding or removing movements inside the edit dialog.
 *
 * @module components/products/product-card
 */

'use client';

import { useId } from 'react';
import { Card, Chip } from '@heroui/react';
import { ProductCardActions } from '@/components/products/product-card-actions';
import { ProductDetails } from '@/components/products/product-details';
import { HoldingIdentity } from '@/components/products/holding-identity';
import { useProductDateLabel } from '@/components/products/use-product-date-label';
import { useDisplayCurrency } from '@/components/dashboard/display-currency-context';
import { ProfitRateDisplay } from '@/components/dashboard/profit-rate-display';
import { calculateProductProfitRates } from '@/lib/domain/services/profit-rate-calculator';
import type { FinancialProduct } from '@/lib/domain/models/product.types';
import { assetCategoryLabel } from '@/lib/domain/models/asset-category';

interface ProductCardProps {
  product: FinancialProduct;
  currentValue?: number;
  /** Total current value in EUR (already includes quantity). */
  currentValueEur?: number;
  /** Total net invested in EUR (signed, already includes quantity). */
  investedEur?: number;
  /** Forward-looking annual return as a decimal (Yahoo: 5y geometric mean). */
  expectedAnnualReturn?: number | null;
  onEdit?: (product: FinancialProduct) => void;
  onDelete?: (product: FinancialProduct) => void;
  onView?: (product: FinancialProduct) => void;
}

/** Formats a signed, two-decimal percentage string without side effects. */
function formatPercentage(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

/** Returns the secondary identifier chip text for any product type. */
function productChipLabel(product: FinancialProduct): string {
  if (product.type === 'YAHOO_FINANCE') return product.yahoo.symbol;
  if (product.type === 'CUSTOM') return product.custom.currency;
  return `${product.valuated.currency} · Valuated`;
}

/**
 * Presents one holding with a comparable value, return, details, and focused actions.
 * @param props - Holding, prepared EUR valuation, return assumption, and action callbacks.
 * @returns A currency-aware card; missing estimates stay unavailable.
 * Actions delegate mutations to the workspace; presentation never changes a holding.
 */
export function ProductCard({
  product,
  currentValue = 0,
  currentValueEur,
  investedEur,
  expectedAnnualReturn,
  onEdit,
  onDelete,
  onView,
}: ProductCardProps) {
  const nameId = useId();
  const { currency, format: formatCurrency } = useDisplayCurrency();
  const isYahoo = product.type === 'YAHOO_FINANCE';
  const totalValue = currentValueEur ?? currentValue * product.quantity;
  const dateString = useProductDateLabel(product);
  const invested =
    investedEur ??
    (isYahoo ? product.yahoo.purchasePrice * product.quantity : 0);
  const returnValue = totalValue - invested;
  const returnPct =
    invested > 0
      ? (returnValue / invested) * 100
      : returnValue === 0
        ? 0
        : null;
  const isPositive = returnValue >= 0;

  return (
    <Card
      className="finance-card holding-card h-full py-0"
      data-testid="product-card"
    >
      <Card.Header className="p-6 pb-5">
        <div className="flex min-w-0 items-start gap-3">
          <HoldingIdentity category={product.assetCategory} />
          <div className="min-w-0 flex-1">
            <h3
              id={nameId}
              className="text-base font-semibold leading-6 tracking-tight text-foreground [overflow-wrap:anywhere]"
            >
              {product.name}
            </h3>
            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
              <Chip
                size="sm"
                variant="secondary"
                className="text-[10px] font-medium"
              >
                {productChipLabel(product)}
              </Chip>
              <span className="text-xs text-muted-foreground">
                {assetCategoryLabel(product.assetCategory)}
              </span>
            </div>
          </div>
        </div>
      </Card.Header>

      <Card.Content className="flex flex-1 flex-col px-6 pb-5">
        <div className="mb-6 pb-6">
          <p className="mb-2 text-xs text-muted-foreground">Current value</p>
          <p
            key={currency}
            className="display-number value-change font-sans text-[1.75rem] font-semibold leading-tight text-foreground"
          >
            {formatCurrency(totalValue)}
          </p>
          <p
            className={`display-number mt-2 text-sm font-medium tracking-normal ${isPositive ? 'text-gain' : 'text-loss'}`}
          >
            {formatCurrency(returnValue)}
            {returnPct != null ? ` (${formatPercentage(returnPct)})` : ''}
          </p>
        </div>

        <ProductDetails
          product={product}
          currentValue={currentValue}
          expectedAnnualReturn={expectedAnnualReturn}
          formatCurrency={formatCurrency}
        />
        <div
          role="group"
          aria-label={`Estimated profit for ${product.name}`}
          className="mt-6 rounded-xl bg-surface-secondary p-3.5"
        >
          <ProfitRateDisplay
            profitRates={calculateProductProfitRates({
              currentValueEur: totalValue,
              expectedAnnualReturn: expectedAnnualReturn ?? null,
            })}
          />
        </div>
      </Card.Content>
      <ProductCardActions
        product={product}
        nameId={nameId}
        onView={onView}
        onEdit={onEdit}
        onDelete={onDelete}
      />
      <p className="px-6 pb-4 text-[10px] text-muted-foreground">
        {dateString}
      </p>
    </Card>
  );
}
