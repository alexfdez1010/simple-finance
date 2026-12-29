'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDisplayCurrency } from '@/components/dashboard/display-currency-context';
import type { ProductType } from '@/lib/domain/models/product.types';

interface AllocationItem {
  name: string;
  value: number;
  type: ProductType;
}

/**
 * Ranks positive holdings by weight with directly labelled proportional bars.
 * @param props - EUR valuations per holding; the supplied array is not mutated.
 * @returns A complete ranking, or an empty state when nothing has a positive value.
 * Bars share one hue because position, not color, identifies each holding.
 */
export function PortfolioAllocationChart({ data }: { data: AllocationItem[] }) {
  const { format } = useDisplayCurrency();
  const positive = data
    .filter((item) => item.value > 0)
    .sort((a, b) => b.value - a.value);
  const total = positive.reduce((sum, item) => sum + item.value, 0);

  return (
    <Card className="h-full">
      <CardHeader>
        <CardTitle>Portfolio Allocation</CardTitle>
      </CardHeader>
      <CardContent>
        {positive.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No products yet
          </p>
        ) : (
          <ol
            aria-label="Portfolio allocation by product"
            className="mt-2 space-y-4"
          >
            {positive.map((item, index) => {
              const share = (item.value / total) * 100;
              return (
                <li key={`${item.name}-${index}`}>
                  <div className="flex items-baseline gap-3 text-[13px]">
                    <span className="min-w-0 flex-1 truncate" title={item.name}>
                      {item.name}
                    </span>
                    <span className="font-medium tabular-nums">
                      {format(item.value, { compact: true })}
                    </span>
                    <span className="w-12 text-right text-xs tabular-nums text-muted-foreground">
                      {share.toFixed(1)}%
                    </span>
                  </div>
                  <div
                    aria-hidden
                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-default"
                  >
                    <div
                      className="h-full rounded-full bg-chart-1"
                      style={{ width: `${share}%` }}
                    />
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
