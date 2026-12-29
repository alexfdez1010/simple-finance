'use client';

import Link from 'next/link';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useDisplayCurrency } from '@/components/dashboard/display-currency-context';
import type { ProductWithValue } from '@/lib/domain/models/product.types';
import { assetCategoryLabel } from '@/lib/domain/models/asset-category';
import { HoldingIdentity } from '@/components/products/holding-identity';
import { PortfolioArtwork } from '@/components/visuals/portfolio-artwork';

/**
 * Shows up to five largest positions as a readable summary, without management dialogs.
 * @param props - Holdings sorted by EUR valuation; no input mutation.
 * @returns A responsive table or first-holding guidance and a management link.
 * Currency formatting follows the current workspace provider.
 */
export function HoldingsPreview({
  products,
}: {
  products: ProductWithValue[];
}) {
  const { format } = useDisplayCurrency();
  return (
    <section
      aria-labelledby="largest-holdings-title"
      className="finance-card pb-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 px-5 py-4 sm:px-6">
        <h2
          id="largest-holdings-title"
          className="text-[15px] font-semibold tracking-tight"
        >
          Largest holdings
        </h2>
        <Link
          href="/dashboard/portfolio"
          prefetch={false}
          className="group inline-flex min-h-11 items-center gap-1.5 text-xs font-medium text-muted-foreground transition-colors hover:text-primary"
        >
          {products.length ? 'View all holdings' : 'Add your first holding'}{' '}
          <ArrowUpRight
            aria-hidden
            size={15}
            className="transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
          />
        </Link>
      </div>
      {products.length ? (
        <table className="w-full table-fixed text-sm">
          <caption className="sr-only">
            Your five largest holdings by current value
          </caption>
          <thead className="bg-surface-secondary/40 text-[11px] text-muted-foreground">
            <tr>
              <th
                scope="col"
                className="w-[44%] px-3 py-2.5 sm:px-6 text-left font-medium"
              >
                Holding
              </th>
              <th scope="col" className="px-3 py-3 text-right font-medium">
                Value
              </th>
              <th
                scope="col"
                className="px-3 py-2.5 sm:px-6 text-right font-medium"
              >
                Gain / loss
              </th>
            </tr>
          </thead>
          <tbody>
            {products.slice(0, 5).map((product) => {
              const gain = product.currentValueEur - product.investedEur;
              return (
                <tr
                  key={product.id}
                  className="transition-colors hover:bg-surface-secondary/40"
                >
                  <th
                    scope="row"
                    className="px-3 py-3 sm:px-6 text-left font-medium [overflow-wrap:anywhere]"
                  >
                    <span className="flex items-center gap-3">
                      <span className="hidden sm:block">
                        <HoldingIdentity category={product.assetCategory} />
                      </span>
                      <span className="min-w-0">
                        {product.name}
                        <span className="mt-1 block text-xs font-normal text-muted-foreground">
                          {assetCategoryLabel(product.assetCategory)}
                        </span>
                      </span>
                    </span>
                  </th>
                  <td className="px-3 py-3 text-right tabular-nums [overflow-wrap:anywhere]">
                    <span className="sm:hidden">
                      {format(product.currentValueEur, { compact: true })}
                    </span>
                    <span className="hidden sm:inline">
                      {format(product.currentValueEur)}
                    </span>
                  </td>
                  <td
                    className={`px-3 py-3 sm:px-6 text-right tabular-nums [overflow-wrap:anywhere] ${gain >= 0 ? 'text-gain' : 'text-loss'}`}
                  >
                    {gain > 0 ? '+' : ''}
                    <span className="sm:hidden">
                      {format(gain, { compact: true })}
                    </span>
                    <span className="hidden sm:inline">{format(gain)}</span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      ) : (
        <div className="flex items-center gap-5 px-5 pb-6 sm:px-6">
          <PortfolioArtwork className="w-24" />
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            Add your first holding to start tracking your portfolio. Market
            assets and custom investments live together in Holdings.
          </p>
        </div>
      )}
    </section>
  );
}
