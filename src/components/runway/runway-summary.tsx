'use client';

import Link from 'next/link';
import { ArrowUpRight } from '@phosphor-icons/react';
import { useDisplayCurrency } from '@/components/dashboard/display-currency-context';
import { computeSafeRunwayProjection } from '@/lib/domain/services/safe-runway-projection';
import type {
  RunwayHolding,
  RunwaySettings,
} from '@/lib/domain/models/runway.types';
import { formatRunwayMonths } from './runway-format';

/** Summarizes the saved monthly plan with the same calculation as the dedicated simulator. */
export function RunwaySummary({
  products,
  settings,
}: {
  products: RunwayHolding[];
  settings: RunwaySettings | null;
}) {
  const { format } = useDisplayCurrency();
  const calculation = settings
    ? computeSafeRunwayProjection(products, settings)
    : null;
  const p = calculation?.projection;
  return (
    <section
      aria-label="Financial runway"
      className="finance-card flex flex-col p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[15px] font-semibold tracking-tight">
          Monthly living cost & FIRE
        </h2>
        <Link
          href="/dashboard/runway"
          prefetch={false}
          className="inline-flex min-h-11 items-center gap-2 text-xs font-medium text-primary"
        >
          Runway & FIRE <ArrowUpRight aria-hidden size={16} />
        </Link>
      </div>
      {p && settings ? (
        <dl className="mt-3 grid gap-x-8 gap-y-1 sm:grid-cols-2 xl:flex-1 xl:grid-cols-1 xl:content-between">
          <div className="flex min-w-0 items-baseline justify-between gap-4 py-2.5 xl:block xl:py-3">
            <dt className="text-xs text-muted-foreground">
              Living cost / month
            </dt>
            <dd className="display-number text-right text-lg font-semibold xl:mt-1.5 xl:text-left xl:text-2xl">
              {format(settings.monthlyExpenses)}
            </dd>
          </div>
          <div className="flex min-w-0 items-baseline justify-between gap-4 py-2.5 xl:block xl:py-3">
            <dt className="text-xs text-muted-foreground">Estimated runway</dt>
            <dd className="text-right text-lg font-semibold xl:mt-1.5 xl:text-left xl:text-2xl">
              {formatRunwayMonths(p.runwayMonths)}
            </dd>
          </div>
          <div className="flex min-w-0 items-baseline justify-between gap-4 py-2.5 xl:block xl:py-3">
            <dt className="text-xs text-muted-foreground">
              Estimated time to FIRE
            </dt>
            <dd
              className={`text-right text-lg font-semibold xl:mt-1.5 xl:text-left xl:text-2xl ${p.fireReached ? 'text-gain' : ''}`}
            >
              {p.fireReached
                ? 'FIRE'
                : p.fireTarget == null
                  ? 'Unavailable'
                  : p.projectedFireMonth == null
                    ? 'Not reached within 50 years'
                    : formatRunwayMonths(p.projectedFireMonth)}
            </dd>
          </div>
          <div className="flex min-w-0 items-baseline justify-between gap-4 py-2.5 xl:block xl:py-3">
            <dt className="text-xs text-muted-foreground">Monthly cost gap</dt>
            <dd className="display-number text-right text-lg font-semibold xl:mt-1.5 xl:text-left xl:text-2xl text-primary">
              {format(p.monthlyIncomeGap)}
            </dd>
          </div>
        </dl>
      ) : (
        <p className="mt-1 text-sm text-muted-foreground">
          {calculation?.error ??
            'Set your monthly living cost and inflation to see how long your portfolio can cover them'}
        </p>
      )}
    </section>
  );
}
