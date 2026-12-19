import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addValuationWithEurBasis,
  createValuatedProductWithEurBasis,
  updateValuationWithEurBasis,
} from '@/lib/domain/services/valuated-product-write-service';
import {
  addValuatedContributionWithEurBasis,
  updateValuatedContributionWithEurBasis,
} from '@/lib/domain/services/valuated-contribution-write-service';
import { convertProductAmountToEurAtDate } from '@/lib/domain/services/product-currency-converter';
import { createValuatedProduct } from '@/lib/infrastructure/database/product-repository';
import {
  addValuation,
  findValuatedProductCurrency,
  findValuationCurrency,
  updateValuation,
} from '@/lib/infrastructure/database/valuation-repository';
import {
  addValuatedContribution,
  findValuatedContributionCurrency,
  updateValuatedContribution,
} from '@/lib/infrastructure/database/valuated-contribution-repository';

vi.mock('@/lib/domain/services/product-currency-converter', () => ({
  convertProductAmountToEurAtDate: vi.fn(),
}));
vi.mock('@/lib/infrastructure/database/product-repository', () => ({
  createValuatedProduct: vi.fn(),
}));
vi.mock('@/lib/infrastructure/database/valuation-repository', () => ({
  addValuation: vi.fn(),
  updateValuation: vi.fn(),
  findValuatedProductCurrency: vi.fn(),
  findValuationCurrency: vi.fn(),
}));
vi.mock(
  '@/lib/infrastructure/database/valuated-contribution-repository',
  () => ({
    addValuatedContribution: vi.fn(),
    updateValuatedContribution: vi.fn(),
    findValuatedContributionCurrency: vi.fn(),
  }),
);

describe('valuated-product-write-service', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('freezes historical EUR basis when creating a valuated product', async () => {
    const date = new Date('2026-01-15T00:00:00Z');
    vi.mocked(convertProductAmountToEurAtDate).mockResolvedValue(920);
    vi.mocked(createValuatedProduct).mockResolvedValue({
      id: 'prod-1',
    } as never);

    await createValuatedProductWithEurBasis({
      name: 'Jim Bot',
      currency: 'USD',
      assetCategory: 'STOCKS',
      daysToLiquidity: 3,
      initialValuation: { value: 1000, date, note: 'Launch' },
    });

    expect(convertProductAmountToEurAtDate).toHaveBeenCalledWith(
      1000,
      'USD',
      date,
    );
    expect(createValuatedProduct).toHaveBeenCalledWith({
      name: 'Jim Bot',
      currency: 'USD',
      assetCategory: 'STOCKS',
      daysToLiquidity: 3,
      initialValuation: { value: 1000, valueEur: 920, date, note: 'Launch' },
    });
  });

  it('freezes EUR basis when adding and updating valuations', async () => {
    const date = new Date('2026-06-01T00:00:00Z');
    vi.mocked(findValuatedProductCurrency).mockResolvedValue('USD');
    vi.mocked(findValuationCurrency).mockResolvedValue('USD');
    vi.mocked(convertProductAmountToEurAtDate).mockResolvedValue(1100);
    vi.mocked(addValuation).mockResolvedValue({ id: 'val-1' } as never);
    vi.mocked(updateValuation).mockResolvedValue({ id: 'val-1' } as never);

    await addValuationWithEurBasis({
      valuatedProductDataId: 'vd-1',
      value: 1200,
      date,
      note: 'Q2',
    });
    expect(addValuation).toHaveBeenCalledWith({
      valuatedProductDataId: 'vd-1',
      value: 1200,
      valueEur: 1100,
      date,
      note: 'Q2',
    });

    await updateValuationWithEurBasis({
      id: 'val-1',
      value: 1250,
      date,
      note: 'Q2 revised',
    });
    expect(updateValuation).toHaveBeenCalledWith({
      id: 'val-1',
      value: 1250,
      valueEur: 1100,
      date,
      note: 'Q2 revised',
    });
  });

  it('rejects negative values and missing parent records', async () => {
    const date = new Date('2026-06-01T00:00:00Z');
    await expect(
      createValuatedProductWithEurBasis({
        name: 'Bad',
        currency: 'EUR',
        assetCategory: 'STOCKS',
        daysToLiquidity: 0,
        initialValuation: { value: -1, date },
      }),
    ).rejects.toThrow('cannot be negative');

    vi.mocked(findValuatedProductCurrency).mockResolvedValue(null);
    await expect(
      addValuationWithEurBasis({
        valuatedProductDataId: 'missing',
        value: 100,
        date,
      }),
    ).rejects.toThrow('Valuated product not found');

    vi.mocked(findValuationCurrency).mockResolvedValue(null);
    await expect(
      updateValuationWithEurBasis({
        id: 'missing',
        value: 100,
        date,
      }),
    ).rejects.toThrow('Valuation not found');
  });

  it('freezes historical EUR basis when adding and updating signed valuated contributions', async () => {
    const date = new Date('2026-06-15T00:00:00Z');
    vi.mocked(findValuatedProductCurrency).mockResolvedValue('USD');
    vi.mocked(findValuatedContributionCurrency).mockResolvedValue('USD');
    vi.mocked(convertProductAmountToEurAtDate).mockResolvedValueOnce(920);
    vi.mocked(convertProductAmountToEurAtDate).mockResolvedValueOnce(-460);
    vi.mocked(addValuatedContribution).mockResolvedValue({
      id: 'vc-1',
    } as never);
    vi.mocked(updateValuatedContribution).mockResolvedValue({
      id: 'vc-1',
    } as never);

    await addValuatedContributionWithEurBasis({
      valuatedProductDataId: 'vd-1',
      amount: 1000,
      date,
      note: 'Deposit',
    });
    expect(convertProductAmountToEurAtDate).toHaveBeenCalledWith(
      1000,
      'USD',
      date,
    );
    expect(addValuatedContribution).toHaveBeenCalledWith({
      valuatedProductDataId: 'vd-1',
      amount: 1000,
      amountEur: 920,
      date,
      note: 'Deposit',
    });

    await updateValuatedContributionWithEurBasis({
      id: 'vc-1',
      amount: -500,
      date,
      note: 'Withdrawal',
    });
    expect(updateValuatedContribution).toHaveBeenCalledWith({
      id: 'vc-1',
      amount: -500,
      amountEur: -460,
      date,
      note: 'Withdrawal',
    });
  });

  it('rejects zero/non-finite contribution amounts and missing parents', async () => {
    const date = new Date('2026-06-15T00:00:00Z');
    await expect(
      addValuatedContributionWithEurBasis({
        valuatedProductDataId: 'vd-1',
        amount: 0,
        date,
      }),
    ).rejects.toThrow('non-zero');

    await expect(
      updateValuatedContributionWithEurBasis({
        id: 'vc-1',
        amount: Number.NaN,
        date,
      }),
    ).rejects.toThrow('non-zero');

    vi.mocked(findValuatedProductCurrency).mockResolvedValue(null);
    await expect(
      addValuatedContributionWithEurBasis({
        valuatedProductDataId: 'missing',
        amount: 100,
        date,
      }),
    ).rejects.toThrow('Valuated product not found');

    vi.mocked(findValuatedContributionCurrency).mockResolvedValue(null);
    await expect(
      updateValuatedContributionWithEurBasis({
        id: 'missing',
        amount: -100,
        date,
      }),
    ).rejects.toThrow('Contribution not found');
  });
});
