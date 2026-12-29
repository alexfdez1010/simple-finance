'use client';

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useDisplayCurrency } from '@/components/dashboard/display-currency-context';

interface CurrencyAllocationItem {
  currency: string;
  value: number;
}

const CURRENCY_COLORS: Record<string, string> = {
  EUR: 'var(--chart-1)',
  USD: 'var(--chart-4)',
  BTC: 'var(--chart-3)',
  ETH: 'var(--chart-2)',
  XAUT: 'var(--chart-5)',
};
const FALLBACK_COLOR = 'var(--muted)';

/**
 * Splits the portfolio by the currency in which each holding is denominated.
 * @param props - EUR valuations grouped by source currency.
 * @returns A single proportional bar and labelled amounts; signed totals omit percentages.
 * Amounts follow the display preference while labels keep the source currency.
 */
export function AllocationByCurrencyChart({
  data,
}: {
  data: CurrencyAllocationItem[];
}) {
  const { format } = useDisplayCurrency();
  const total = data.reduce((sum, item) => sum + item.value, 0);
  const canChart = total > 0 && data.every((item) => item.value >= 0);
  const color = (currency: string) =>
    CURRENCY_COLORS[currency] ?? FALLBACK_COLOR;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Allocation by Currency</CardTitle>
      </CardHeader>
      <CardContent>
        {data.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            Add a product to see your currency exposure
          </p>
        ) : (
          <>
            {canChart && (
              <div aria-hidden className="mt-2 mb-5 flex h-3 gap-0.5">
                {data
                  .filter((item) => item.value > 0)
                  .map((item) => (
                    <div
                      key={item.currency}
                      className="min-w-1 rounded-sm first:rounded-l-full last:rounded-r-full"
                      style={{
                        flexGrow: item.value / total,
                        flexBasis: 0,
                        backgroundColor: color(item.currency),
                      }}
                    />
                  ))}
              </div>
            )}
            <ul
              aria-label="Currency values"
              className="grid gap-x-10 gap-y-4 sm:grid-cols-2 xl:grid-cols-4"
            >
              {data.map((item) => (
                <li key={item.currency} className="min-w-0">
                  <p className="flex items-center gap-2 text-xs text-muted-foreground">
                    <span
                      aria-hidden
                      className="size-2 rounded-full"
                      style={{ backgroundColor: color(item.currency) }}
                    />
                    {item.currency}
                  </p>
                  <p className="display-number mt-1 text-lg font-semibold">
                    {format(item.value)}
                    <span className="ml-2 text-xs font-normal tracking-normal text-muted-foreground">
                      {canChart
                        ? `${((item.value / total) * 100).toFixed(1)}%`
                        : '—'}
                    </span>
                  </p>
                </li>
              ))}
            </ul>
          </>
        )}
      </CardContent>
    </Card>
  );
}
