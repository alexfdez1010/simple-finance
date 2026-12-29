/**
 * Profit rate display component with cycling periods
 * Shows daily/weekly/monthly profit from custom + Yahoo products. Yahoo
 * products feed in the geometric-mean annual return of their last 5 years.
 * @module components/dashboard/profit-rate-display
 */

'use client';

import { useState } from 'react';
import { Button } from '@heroui/react';
import { ArrowRight } from '@phosphor-icons/react';
import { useDisplayCurrency } from '@/components/dashboard/display-currency-context';
import type { ProfitRates } from '@/lib/domain/services/profit-rate-calculator';

type ProfitPeriod = 'daily' | 'weekly' | 'monthly' | 'annual';

const PERIOD_CONFIG: Record<
  ProfitPeriod,
  {
    label: string;
    valueKey: keyof ProfitRates;
    pctKey: keyof ProfitRates;
    next: string;
  }
> = {
  daily: {
    label: 'Daily',
    valueKey: 'daily',
    pctKey: 'dailyPct',
    next: 'Weekly',
  },
  weekly: {
    label: 'Weekly',
    valueKey: 'weekly',
    pctKey: 'weeklyPct',
    next: 'Monthly',
  },
  monthly: {
    label: 'Monthly',
    valueKey: 'monthly',
    pctKey: 'monthlyPct',
    next: 'Annual',
  },
  annual: {
    label: 'Annual',
    valueKey: 'annual',
    pctKey: 'annualPct',
    next: 'Daily',
  },
};

const PERIOD_ORDER: ProfitPeriod[] = ['daily', 'weekly', 'monthly', 'annual'];

interface ProfitRateDisplayProps {
  profitRates: ProfitRates | null;
  /** Aligns with dense holding rows by reducing the amount size. */
  compact?: boolean;
}

/**
 * Profit rate display component
 * Cycles through daily/weekly/monthly/annual on button click
 *
 * @param props - Prepared EUR projections, or null when no estimate is available.
 * @returns Currency-aware amount and percentage, or an explicit missing state.
 * Only the local period changes; zero and negative projections remain visible.
 */
export function ProfitRateDisplay({
  profitRates,
  compact = false,
}: ProfitRateDisplayProps) {
  const { currency, format } = useDisplayCurrency();
  const [currentPeriod, setCurrentPeriod] = useState<ProfitPeriod>('daily');

  /** Advances to the next supported profit period. */
  const handleCycle = () => {
    const currentIndex = PERIOD_ORDER.indexOf(currentPeriod);
    const nextIndex = (currentIndex + 1) % PERIOD_ORDER.length;
    setCurrentPeriod(PERIOD_ORDER[nextIndex]);
  };

  const config = PERIOD_CONFIG[currentPeriod];
  const value = profitRates?.[config.valueKey] ?? 0;
  const pct = profitRates?.[config.pctKey] ?? 0;
  const sign = value >= 0 ? '+' : '';
  const absoluteValue = format(value, { absolute: true });
  const signedValue = value >= 0 ? `+${absoluteValue}` : `-${absoluteValue}`;

  return (
    <div className={`flex min-w-0 flex-col ${compact ? '' : 'gap-1'}`}>
      <div className="flex items-center justify-between gap-x-1">
        <p className="text-xs font-medium text-muted-foreground">
          Estimated {config.label.toLowerCase()} profit
        </p>
        <Button
          onPress={handleCycle}
          size="sm"
          variant="ghost"
          className={`group min-h-11 shrink-0 ${compact ? '-my-1.5 px-2 text-xs text-muted-foreground' : ''}`}
          aria-label={`Show ${config.next.toLowerCase()} profit`}
        >
          {config.next}
          <ArrowRight
            aria-hidden
            size={14}
            className="transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none"
          />
        </Button>
      </div>
      <div
        className="flex min-w-0 flex-wrap items-baseline gap-2"
        aria-live="polite"
        aria-atomic="true"
      >
        {profitRates ? (
          <div
            key={`${currency}-${currentPeriod}`}
            className="value-change flex min-w-0 flex-wrap items-baseline gap-2"
          >
            <p
              className={`display-number min-w-0 font-semibold ${compact ? 'text-[15px]' : 'text-xl'} ${
                value >= 0 ? 'text-gain' : 'text-loss'
              }`}
            >
              {signedValue}
            </p>
            <span
              className={`text-xs font-medium tabular-nums ${
                value >= 0 ? 'text-gain' : 'text-loss'
              }`}
            >
              {sign}
              {pct.toFixed(2)}%
            </span>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground">
            — Return estimate unavailable
          </p>
        )}
      </div>
    </div>
  );
}
