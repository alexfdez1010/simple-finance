'use client';

import { TrendDown, TrendUp } from '@phosphor-icons/react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDisplayCurrency } from '@/components/dashboard/display-currency-context';
import type { ProductType } from '@/lib/domain/models/product.types';

interface PerformerData {
  name: string;
  symbol: string;
  returnPct: number;
  returnValue: number;
  type: ProductType;
}

/**
 * Ranks every holding by percentage return without mutating the supplied data.
 * @param props - Return percentages and EUR amounts per holding.
 * @returns A fully visible ranking, read down each column, or an empty state.
 */
export function TopPerformers({ performers }: { performers: PerformerData[] }) {
  const { format } = useDisplayCurrency();
  const sorted = [...performers].sort((a, b) => b.returnPct - a.returnPct);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Performance Ranking</CardTitle>
      </CardHeader>
      <CardContent>
        {sorted.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">
            No products yet
          </p>
        ) : (
          <ol className="gap-x-12 md:columns-2">
            {sorted.map((item, index) => {
              const positive = item.returnPct >= 0;
              const Icon = positive ? TrendUp : TrendDown;
              const tone = positive ? 'text-gain' : 'text-loss';
              const amount = format(item.returnValue, { absolute: true });
              return (
                <li
                  key={`${item.name}-${index}`}
                  className="flex break-inside-avoid items-center gap-3 py-2.5"
                >
                  <span className="w-5 text-xs tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span
                      className="block truncate text-sm font-medium"
                      title={item.name}
                    >
                      {item.name}
                    </span>
                    <span className="mt-0.5 block text-xs text-muted-foreground">
                      {item.symbol}
                    </span>
                  </span>
                  <span className={`text-right tabular-nums ${tone}`}>
                    <span className="flex items-center justify-end gap-1.5 text-sm font-semibold">
                      <Icon aria-hidden size={14} weight="bold" />
                      {positive ? '+' : ''}
                      {item.returnPct.toFixed(2)}%
                    </span>
                    <span className="mt-0.5 block text-xs">
                      {item.returnValue >= 0 ? '+' : '-'}
                      {amount}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>
        )}
      </CardContent>
    </Card>
  );
}
