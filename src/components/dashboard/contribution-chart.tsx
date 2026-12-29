'use client';

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { useDisplayCurrency } from '@/components/dashboard/display-currency-context';
import { contributionScale } from './contribution-scale';

interface ContributionItem {
  name: string;
  returnValue: number;
}

/**
 * Compares each holding's monetary gain or loss around a shared zero line.
 * @param props - Per-product EUR returns; zero results are omitted and input is not mutated.
 * @returns Up to ten directly labelled diverging bars and their net amount.
 * Full names stay available on narrow screens, where bars move below their label.
 */
export function ContributionChart({ data }: { data: ContributionItem[] }) {
  const { format } = useDisplayCurrency();
  const sorted = data
    .filter((item) => item.returnValue !== 0)
    .sort((a, b) => Math.abs(b.returnValue) - Math.abs(a.returnValue))
    .slice(0, 10);
  const net = sorted.reduce((sum, item) => sum + item.returnValue, 0);
  const scale = contributionScale(sorted.map((item) => item.returnValue));
  /** Adds an explicit gain sign; losses already include theirs. */
  const signed = (value: number) => `${value > 0 ? '+' : ''}${format(value)}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Contribution to Return</CardTitle>
        <CardDescription>
          {sorted.length
            ? 'Gain or loss per product'
            : 'No gains or losses yet, add products with returns'}
        </CardDescription>
      </CardHeader>
      {sorted.length > 0 && (
        <CardContent>
          <p
            className={`display-number mb-5 text-2xl font-semibold ${net >= 0 ? 'text-gain' : 'text-loss'}`}
          >
            {signed(net)}
          </p>
          <ol aria-label="Contribution by product" className="space-y-4">
            {sorted.map((item, index) => {
              const bar = scale.bar(item.returnValue);
              return (
                <li
                  key={`${item.name}-${index}`}
                  className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-1.5 text-[13px] md:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_8.5rem]"
                >
                  <span className="truncate" title={item.name}>
                    {item.name}
                  </span>
                  <span
                    aria-hidden
                    className="relative col-span-2 row-start-2 h-2 md:col-span-1 md:col-start-2 md:row-start-1 md:h-5"
                  >
                    <span
                      className={`absolute inset-y-0 rounded-sm ${item.returnValue > 0 ? 'bg-gain' : 'bg-loss'}`}
                      style={{
                        left: `${bar.start}%`,
                        width: `max(2px, ${bar.width}%)`,
                      }}
                    />
                    <span
                      className="absolute -inset-y-1 w-px bg-(--border-secondary)"
                      style={{ left: `${scale.zero}%` }}
                    />
                  </span>
                  <span
                    className={`text-right font-medium tabular-nums md:col-start-3 ${item.returnValue > 0 ? 'text-gain' : 'text-loss'}`}
                  >
                    {signed(item.returnValue)}
                  </span>
                </li>
              );
            })}
          </ol>
        </CardContent>
      )}
    </Card>
  );
}
