import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { queryHoldings } from '@/components/dashboard/holdings-query';
import { DisplayCurrencyProvider } from '@/components/dashboard/display-currency-context';
import { ProductCard } from '@/components/products/product-card';
import { ValuatedContributions } from '@/components/products/valuated-contributions';
import { ValuatedValuations } from '@/components/products/valuated-valuations';
import {
  addValuatedContributionAction,
  deleteValuatedContributionAction,
} from '@/lib/actions/valuated-contribution-actions';
import type { ProductWithValue } from '@/lib/domain/models/product.types';
import { createHoldingsFixtures } from './holdings-fixtures';

vi.mock('@/lib/actions/valuation-actions', () => ({
  addValuationAction: vi.fn(),
  updateValuationAction: vi.fn(),
  deleteValuationAction: vi.fn(),
}));
vi.mock('@/lib/actions/valuated-contribution-actions', () => ({
  addValuatedContributionAction: vi.fn(),
  updateValuatedContributionAction: vi.fn(),
  deleteValuatedContributionAction: vi.fn(),
}));

afterEach(cleanup);

const ts = new Date('2026-01-01T00:00:00Z');

function createValuatedFixture(
  overrides?: Partial<Extract<ProductWithValue, { type: 'VALUATED' }>>,
): Extract<ProductWithValue, { type: 'VALUATED' }> {
  return {
    id: 'jim-bot',
    type: 'VALUATED',
    assetCategory: 'STOCKS',
    daysToLiquidity: 2,
    name: 'Jim Bot Fund',
    quantity: 1,
    createdAt: ts,
    updatedAt: ts,
    currentValue: 1200,
    currentValueEur: 1200,
    investedEur: 1000,
    expectedAnnualReturn: 0.2,
    valuated: {
      id: 'jim-bot-data',
      currency: 'USD',
      valuations: [
        {
          id: 'v1',
          value: 1000,
          valueEur: 1000,
          date: new Date('2025-01-01T00:00:00Z'),
          note: 'Initial',
          createdAt: ts,
          updatedAt: ts,
        },
        {
          id: 'v2',
          value: 1200,
          valueEur: 1200,
          date: new Date('2026-01-01T00:00:00Z'),
          note: 'Year end',
          createdAt: ts,
          updatedAt: ts,
        },
      ],
      contributions: [
        {
          id: 'c1',
          amount: 1000,
          amountEur: 1000,
          date: new Date('2025-01-01T00:00:00Z'),
          note: 'Initial investment',
          createdAt: ts,
          updatedAt: ts,
        },
      ],
    },
    ...overrides,
  };
}

describe('valuated holdings UI and filtering', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('filters holdings by VALUATED type and matches valuated currency/name in search', () => {
    const valuated = createValuatedFixture();
    const all: ProductWithValue[] = [...createHoldingsFixtures(), valuated];

    expect(
      queryHoldings(all, '', 'value', 'VALUATED').map((p) => p.id),
    ).toEqual(['jim-bot']);
    expect(queryHoldings(all, 'jim', 'value').map((p) => p.id)).toEqual([
      'jim-bot',
    ]);
    expect(queryHoldings(all, 'valuated', 'value').map((p) => p.id)).toEqual([
      'jim-bot',
    ]);
  });

  it('renders ProductCard for a valuated holding with net invested, annual return, and valuation count', () => {
    const product = createValuatedFixture();
    render(
      <DisplayCurrencyProvider
        rates={{ EUR: 1, USD: 1, BTC: 1, ETH: 1, XAUT: 1 }}
      >
        <ProductCard
          product={product}
          currentValue={product.currentValue}
          currentValueEur={product.currentValueEur}
          investedEur={product.investedEur}
          expectedAnnualReturn={product.expectedAnnualReturn}
        />
      </DisplayCurrencyProvider>,
    );

    expect(screen.getByText('Jim Bot Fund')).toBeTruthy();
    expect(screen.getByText('USD · Valuated')).toBeTruthy();
    expect(screen.getByText('Net invested')).toBeTruthy();
    expect(screen.getByText('Annual return')).toBeTruthy();
    expect(screen.getByText('+20.00%')).toBeTruthy();
    expect(screen.getByText('2')).toBeTruthy();
  });

  it('shows Need 2+ valuations when a valuated holding has only one valuation', () => {
    const single = createValuatedFixture({
      expectedAnnualReturn: null,
      valuated: {
        id: 'single-data',
        currency: 'EUR',
        valuations: [
          {
            id: 'v1',
            value: 1000,
            valueEur: 1000,
            date: new Date('2026-01-01T00:00:00Z'),
            note: 'Start',
            createdAt: ts,
            updatedAt: ts,
          },
        ],
        contributions: [],
      },
    });
    render(
      <DisplayCurrencyProvider
        rates={{ EUR: 1, USD: 1, BTC: 1, ETH: 1, XAUT: 1 }}
      >
        <ProductCard
          product={single}
          currentValue={single.currentValue}
          currentValueEur={single.currentValueEur}
          investedEur={single.investedEur}
          expectedAnnualReturn={single.expectedAnnualReturn}
        />
      </DisplayCurrencyProvider>,
    );

    expect(screen.getByText('Need 2+ valuations')).toBeTruthy();
  });

  it('renders ValuatedValuations with newest-first list and live real return', () => {
    const product = createValuatedFixture();
    render(
      <ValuatedValuations
        valuatedProductDataId={product.valuated.id}
        currency={product.valuated.currency}
        valuations={product.valuated.valuations}
        contributions={product.valuated.contributions}
        onChanged={vi.fn()}
      />,
    );

    expect(screen.getByText('Valuations (2) · USD')).toBeTruthy();
    expect(screen.getByText('Real return (USD)')).toBeTruthy();
    expect(screen.getByText('+20.00% / yr')).toBeTruthy();
    expect(screen.getByText(/2026-01-01 · Year end/)).toBeTruthy();
    expect(screen.getByText(/2025-01-01 · Initial/)).toBeTruthy();
  });

  it('renders ValuatedContributions and supports adding withdrawals and deleting rows', async () => {
    const product = createValuatedFixture();
    const onChanged = vi.fn();
    vi.mocked(addValuatedContributionAction).mockResolvedValue({
      success: true,
      id: 'c2',
    });
    vi.mocked(deleteValuatedContributionAction).mockResolvedValue({
      success: true,
    });

    render(
      <ValuatedContributions
        valuatedProductDataId={product.valuated.id}
        currency={product.valuated.currency}
        contributions={product.valuated.contributions}
        valuations={product.valuated.valuations}
        onChanged={onChanged}
      />,
    );

    expect(screen.getByText('Contributions (1) · USD')).toBeTruthy();
    expect(screen.getByText('+20.00% / yr')).toBeTruthy();

    // Open add form and reject zero amount
    fireEvent.click(screen.getByRole('button', { name: /add contribution/i }));
    fireEvent.change(screen.getByLabelText(/amount/i), {
      target: { value: '0' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));
    expect(screen.getByText('Amount must be a non-zero number')).toBeTruthy();

    // Enter a negative withdrawal and save
    fireEvent.change(screen.getByLabelText(/amount/i), {
      target: { value: '-200' },
    });
    fireEvent.change(screen.getByLabelText(/date/i), {
      target: { value: '2025-07-02' },
    });
    fireEvent.change(screen.getByLabelText(/note/i), {
      target: { value: 'Partial withdrawal' },
    });
    fireEvent.click(screen.getByRole('button', { name: /^save$/i }));

    await waitFor(() =>
      expect(addValuatedContributionAction).toHaveBeenCalledWith(
        'jim-bot-data',
        -200,
        new Date('2025-07-02'),
        'Partial withdrawal',
      ),
    );
    expect(screen.getByText('Contributions (2) · USD')).toBeTruthy();
    expect(screen.getByText('+800 $')).toBeTruthy();
    expect(onChanged).toHaveBeenCalled();

    // Delete the newly added contribution
    const deleteButtons = screen.getAllByRole('button', {
      name: /delete movement/i,
    });
    fireEvent.click(deleteButtons[1]);
    await waitFor(() =>
      expect(deleteValuatedContributionAction).toHaveBeenCalledWith('c2'),
    );
  });
});
