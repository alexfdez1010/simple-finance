/**
 * Holding row. All amounts render in the user-selected display currency
 * (the dashboard global selector); per-product currency only matters when
 * adding or removing movements inside the edit dialog.
 *
 * @module components/products/product-card
 */

'use client';

import { useId } from 'react';
import {
  ProductCardActions,
  type ProductActionHandlers,
} from '@/components/products/product-card-actions';
import { ProductDetails } from '@/components/products/product-details';
import { HoldingIdentity } from '@/components/products/holding-identity';
import { useProductDateLabel } from '@/components/products/use-product-date-label';
import { useDisplayCurrency } from '@/components/dashboard/display-currency-context';
import { ProfitRateDisplay } from '@/components/dashboard/profit-rate-display';
import { calculateProductProfitRates } from '@/lib/domain/services/profit-rate-calculator';
import type { FinancialProduct } from '@/lib/domain/models/product.types';
import { assetCategoryLabel } from '@/lib/domain/models/asset-category';

interface ProductCardProps extends ProductActionHandlers {
  product: FinancialProduct;
  currentValue?: number;
  /** Total current value in EUR (already includes quantity). */
  currentValueEur?: number;
  /** Total net invested in EUR (signed, already includes quantity). */
  investedEur?: number;
  /** Forward-looking annual return as a decimal (Yahoo: 5y geometric mean). */
  expectedAnnualReturn?: number | null;
  /** Percentage of the whole portfolio; omitted when signed totals make it meaningless. */
  portfolioShare?: number | null;
}

/** Formats a signed, two-decimal percentage string without side effects. */
function formatPercentage(value: number): string {
  return `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
}

/** Returns the secondary identifier text for any product type. */
function productChipLabel(product: FinancialProduct): string {
  if (product.type === 'YAHOO_FINANCE') return product.yahoo.symbol;
  if (product.type === 'CUSTOM') return product.custom.currency;
  return `${product.valuated.currency} · Valuated`;
}

/**
 * Presents one holding with a comparable value, return, details, and focused actions.
 * @param props - Holding, prepared EUR valuation, return assumption, and action callbacks.
 * @returns A currency-aware row that reflows with its container; missing estimates stay unavailable.
 * Actions delegate mutations to the workspace; presentation never changes a holding.
 */
export function ProductCard({
  product,
  currentValue = 0,
  currentValueEur,
  investedEur,
  expectedAnnualReturn,
  portfolioShare,
  ...actions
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
    <article
      aria-labelledby={nameId}
      className="finance-card grid min-w-0 gap-x-6 gap-y-4 p-4 transition-colors @md:grid-cols-[minmax(0,1fr)_auto] sm:p-5 @5xl:rounded-xl @5xl:bg-transparent @5xl:shadow-none @5xl:hover:bg-surface-secondary/60 @5xl:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)_minmax(0,1.15fr)_minmax(0,1.2fr)_auto] @5xl:items-center"
      data-testid="product-card"
    >
      <div className="flex min-w-0 items-start gap-3">
        <HoldingIdentity category={product.assetCategory} />
        <div className="min-w-0 flex-1">
          <h3
            id={nameId}
            className="text-[15px] leading-snug font-semibold tracking-tight [overflow-wrap:anywhere]"
          >
            {product.name}
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">
              {productChipLabel(product)}
            </span>{' '}
            {assetCategoryLabel(product.assetCategory)}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{dateString}</p>
        </div>
      </div>

      <div className="min-w-0 @md:text-right @5xl:text-left">
        <p
          key={currency}
          className="display-number value-change text-xl leading-tight font-semibold"
        >
          {formatCurrency(totalValue)}
        </p>
        <p
          className={`display-number mt-1 text-[13px] font-medium tracking-normal ${isPositive ? 'text-gain' : 'text-loss'}`}
        >
          {isPositive ? '+' : ''}
          {formatCurrency(returnValue)}
          {returnPct != null ? ` (${formatPercentage(returnPct)})` : ''}
        </p>
        {portfolioShare != null && (
          <HoldingShare share={portfolioShare} name={product.name} />
        )}
      </div>

      <div className="@md:col-span-2 @5xl:col-span-1">
        <ProductDetails
          product={product}
          currentValue={currentValue}
          expectedAnnualReturn={expectedAnnualReturn}
          formatCurrency={formatCurrency}
        />
      </div>

      <div
        role="group"
        aria-label={`Estimated profit for ${product.name}`}
        className="min-w-0"
      >
        <ProfitRateDisplay
          compact
          profitRates={calculateProductProfitRates({
            currentValueEur: totalValue,
            expectedAnnualReturn: expectedAnnualReturn ?? null,
          })}
        />
      </div>
      <div className="-ml-3 @md:ml-0 @md:self-center">
        <ProductCardActions product={product} nameId={nameId} {...actions} />
      </div>
    </article>
  );
}

/** Shows a holding's portfolio weight as text and an equivalent decorative bar. */
function HoldingShare({ share, name }: { share: number; name: string }) {
  return (
    <div
      className="mt-2 flex items-center gap-2 text-xs text-muted-foreground @md:justify-end @5xl:justify-start"
      title={`${name}: ${share.toFixed(1)}% of portfolio`}
    >
      <span
        aria-hidden
        className="h-1 w-14 shrink-0 overflow-hidden rounded-full bg-default"
      >
        <span
          className="block h-full rounded-full bg-chart-1"
          style={{ width: `${share}%` }}
        />
      </span>
      <span className="tabular-nums">
        {share.toFixed(1)}%<span className="sr-only"> of portfolio</span>
      </span>
    </div>
  );
}
