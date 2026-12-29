import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AllocationByCurrencyChart } from '@/components/dashboard/allocation-by-currency-chart';
import {
  formatMonth,
  formatSnapshotDate,
} from '@/components/dashboard/chart-dates';
import { ContributionChart } from '@/components/dashboard/contribution-chart';
import { contributionScale } from '@/components/dashboard/contribution-scale';
import { DisplayCurrencyProvider } from '@/components/dashboard/display-currency-context';
import { portfolioShare } from '@/components/dashboard/holdings-query';
import { PortfolioAllocationChart } from '@/components/dashboard/portfolio-allocation-chart';
import { RangeSelector } from '@/components/ui/range-selector';

afterEach(cleanup);

/** Renders currency-aware content with identity conversion rates. */
function renderWithCurrency(children: React.ReactNode) {
  return render(
    <DisplayCurrencyProvider
      rates={{ EUR: 1, USD: 1, BTC: 1, ETH: 1, XAUT: 1 }}
    >
      {children}
    </DisplayCurrencyProvider>,
  );
}

describe('contribution scale', () => {
  it('uses the full track for one-sided results', () => {
    const scale = contributionScale([50, 100]);
    expect(scale.zero).toBe(0);
    expect(scale.bar(50)).toEqual({ start: 0, width: 50 });
  });

  it('places losses left of a proportional zero line', () => {
    const scale = contributionScale([75, -25]);
    expect(scale.zero).toBe(25);
    expect(scale.bar(-25)).toEqual({ start: 0, width: 25 });
    expect(scale.bar(75)).toEqual({ start: 25, width: 75 });
  });

  it('keeps empty and zero input finite', () => {
    expect(contributionScale([]).bar(0)).toEqual({ start: 0, width: 0 });
  });
});

describe('chart dates', () => {
  it('labels calendar months and days without a timezone shift', () => {
    expect(formatMonth('2026-01')).toBe('Jan 26');
    expect(formatSnapshotDate('2026-01-01')).toBe('Jan 1, 2026');
  });

  it('keeps unrecognized labels unchanged', () => {
    expect(formatMonth('Total')).toBe('Total');
    expect(formatSnapshotDate('unknown')).toBe('unknown');
  });
});

describe('portfolio share', () => {
  it('uses the complete positive portfolio as denominator', () => {
    expect(
      portfolioShare(25, [{ currentValueEur: 25 }, { currentValueEur: 75 }]),
    ).toBe(25);
  });

  it.each([[[{ currentValueEur: 0 }]], [[{ currentValueEur: -5 }]], [[]]])(
    'omits meaningless shares for %j',
    (holdings) => {
      expect(portfolioShare(0, holdings)).toBeNull();
    },
  );
});

describe('directly labelled analytics', () => {
  it('ranks holdings by weight without mutating them', () => {
    const data = [
      { name: 'Small', value: 25, type: 'CUSTOM' as const },
      { name: 'Large', value: 75, type: 'CUSTOM' as const },
    ];
    renderWithCurrency(<PortfolioAllocationChart data={data} />);
    const items = screen.getAllByRole('listitem');
    expect(items[0].textContent).toContain('Large');
    expect(items[0].textContent).toContain('75.0%');
    expect(data[0].name).toBe('Small');
  });

  it('omits currency percentages when a signed value makes them misleading', () => {
    renderWithCurrency(
      <AllocationByCurrencyChart
        data={[
          { currency: 'EUR', value: 100 },
          { currency: 'USD', value: -20 },
        ]}
      />,
    );
    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.queryByText(/%/)).toBeNull();
  });

  it('shows signed contributions and hides exact zeros', () => {
    renderWithCurrency(
      <ContributionChart
        data={[
          { name: 'Winner', returnValue: 30 },
          { name: 'Flat', returnValue: 0 },
          { name: 'Loser', returnValue: -10 },
        ]}
      />,
    );
    expect(screen.queryByText('Flat')).toBeNull();
    expect(screen.getByText(/^\+30,00/)).toBeTruthy();
    expect(screen.getByText(/^-10,00/).className).toContain('text-loss');
  });
});

describe('RangeSelector', () => {
  it('exposes selection and blocks unavailable windows', () => {
    const onChange = vi.fn();
    render(
      <RangeSelector
        label="Range"
        options={[30, 60, 90] as const}
        value={30}
        unit="d"
        onChange={onChange}
        isDisabled={(value) => value === 90}
      />,
    );
    const button = (name: string) => screen.getByRole('button', { name });
    expect(button('30d').getAttribute('aria-pressed')).toBe('true');
    fireEvent.click(button('60d'));
    fireEvent.click(button('90d'));
    expect(onChange).toHaveBeenCalledExactlyOnceWith(60);
  });
});
