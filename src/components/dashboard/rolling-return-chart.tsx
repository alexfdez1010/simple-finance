/** Shows trailing returns to reveal the portfolio's recent momentum. */

'use client';

import { useMemo, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ReferenceLine,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { RangeSelector } from '@/components/ui/range-selector';

interface RollingReturnChartProps {
  data: Array<{ date: string; value: number }>;
}

const chartConfig = {
  rolling: { label: 'Rolling return', color: 'var(--chart-1)' },
} satisfies ChartConfig;

type Window = 7 | 14 | 30;
const WINDOW_OPTIONS: Window[] = [7, 14, 30];

/**
 * Computes trailing-window percentage return for each available point.
 *
 * @param series - Sorted date/value pairs
 * @param window - Trailing window length in days
 * @returns Array of date/return% points (omits points without enough history)
 */
function computeRolling(
  series: Array<{ date: string; value: number }>,
  window: Window,
): Array<{ date: string; rolling: number }> {
  const out: Array<{ date: string; rolling: number }> = [];
  for (let i = window; i < series.length; i++) {
    const past = series[i - window].value;
    const now = series[i].value;
    if (past > 0)
      out.push({ date: series[i].date, rolling: ((now - past) / past) * 100 });
  }
  return out;
}

/**
 * Trailing rolling-return area chart with window selector.
 *
 * @param props - Component props with portfolio evolution data
 * @returns Chart element
 */
export function RollingReturnChart({ data }: RollingReturnChartProps) {
  const [window, setWindow] = useState<Window>(7);

  const series = useMemo(() => computeRolling(data, window), [data, window]);

  if (series.length < 2) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Rolling Return</CardTitle>
          <CardDescription>
            Needs more daily snapshots than the selected window
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const last = series[series.length - 1].rolling;
  const best = series.reduce(
    (m, p) => (p.rolling > m ? p.rolling : m),
    -Infinity,
  );
  const worst = series.reduce(
    (m, p) => (p.rolling < m ? p.rolling : m),
    Infinity,
  );
  const positive = last >= 0;

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1.5">
            <CardTitle>Rolling Return</CardTitle>
            <CardDescription>Trailing {window}-day % return</CardDescription>
          </div>
          <RangeSelector
            label="Rolling return window"
            options={WINDOW_OPTIONS}
            value={window}
            unit="d"
            onChange={setWindow}
            isDisabled={(w) => data.length <= w}
          />
        </div>
      </CardHeader>
      <CardContent>
        <div className="mb-4 flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <p
            className={`display-number text-2xl font-semibold ${positive ? 'text-gain' : 'text-loss'}`}
          >
            {positive ? '+' : ''}
            {last.toFixed(2)}%
          </p>
          <span className="text-xs font-medium text-muted-foreground tabular-nums">
            best <span className="text-gain">+{best.toFixed(2)}%</span> · worst{' '}
            <span className="text-loss">{worst.toFixed(2)}%</span>
          </span>
        </div>
        <ChartContainer config={chartConfig} className="h-[200px] w-full">
          <AreaChart data={series} margin={{ left: 4, right: 4 }}>
            <CartesianGrid vertical={false} strokeOpacity={0.3} />
            <XAxis
              dataKey="date"
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              tickFormatter={(v) =>
                new Date(v).toLocaleDateString('en-US', {
                  month: 'short',
                  day: 'numeric',
                })
              }
            />
            <YAxis
              tickLine={false}
              axisLine={false}
              width={50}
              tick={{ fontSize: 11 }}
              tickFormatter={(v) => `${Number(v).toFixed(1)}%`}
            />
            <ReferenceLine y={0} stroke="var(--border)" />
            <ChartTooltip
              content={
                <ChartTooltipContent
                  labelFormatter={(v) =>
                    new Date(v as string).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      year: 'numeric',
                    })
                  }
                  formatter={(v) => {
                    const n = Number(v);
                    const sign = n >= 0 ? '+' : '';
                    return [`${sign}${n.toFixed(2)}%`, 'Return'];
                  }}
                />
              }
            />
            <Area
              isAnimationActive={false}
              dataKey="rolling"
              type="monotone"
              fill="var(--color-rolling)"
              fillOpacity={0.14}
              stroke="var(--color-rolling)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      </CardContent>
    </Card>
  );
}
