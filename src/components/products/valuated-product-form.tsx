/**
 * Valuated product creation form. Captures asset metadata plus the initial
 * dated valuation. Currency is locked at creation just like custom products.
 *
 * @module components/products/valuated-product-form
 */

'use client';

import { useState } from 'react';
import { createValuatedProductAction } from '@/lib/actions/valuated-product-actions';
import { Input } from '@/components/ui/input';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { FormError, LoadingButton } from '@/components/products/form-actions';
import {
  currencySymbol,
  type CustomProductCurrency,
} from '@/components/products/currency-options';
import { CurrencySelect } from '@/components/products/currency-select';
import { AssetCategorySelect } from '@/components/products/asset-category-select';
import { DaysToLiquidityField } from '@/components/products/days-to-liquidity-field';
import {
  DEFAULT_ASSET_CATEGORY,
  type AssetCategory,
} from '@/lib/domain/models/asset-category';

interface ValuatedProductFormProps {
  onSuccess: () => void;
}

/** Returns today's UTC date formatted as YYYY-MM-DD. */
const todayIso = () => new Date().toISOString().split('T')[0];

/**
 * Form for creating a valuated asset with an initial dated valuation.
 *
 * @param props - Form props with success callback
 * @returns Form element
 */
export function ValuatedProductForm({ onSuccess }: ValuatedProductFormProps) {
  const [formData, setFormData] = useState({
    name: '',
    currency: 'EUR' as CustomProductCurrency,
    initialValue: '',
    initialDate: todayIso(),
    note: '',
  });
  const [assetCategory, setAssetCategory] = useState<AssetCategory>(
    DEFAULT_ASSET_CATEGORY,
  );
  const [daysToLiquidity, setDaysToLiquidity] = useState('0');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Updates one text-backed form field immutably. */
  const update = (field: string, value: string) =>
    setFormData((current) => ({ ...current, [field]: value }));

  const symbol = currencySymbol(formData.currency);

  /** Submits the valuated product creation request. */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const value = parseFloat(formData.initialValue);
      if (Number.isNaN(value) || value < 0) {
        throw new Error('Initial value must be zero or positive');
      }
      const result = await createValuatedProductAction(
        formData.name,
        value,
        new Date(formData.initialDate),
        formData.currency,
        formData.note.trim() || null,
        assetCategory,
        parseInt(daysToLiquidity, 10) || 0,
      );
      if (!result.success) {
        throw new Error(result.error || 'Failed to create product');
      }
      onSuccess();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit}>
      <FieldGroup className="gap-4">
        <Field>
          <FieldLabel htmlFor="valuated-name">Product Name</FieldLabel>
          <Input
            id="valuated-name"
            value={formData.name}
            onChange={(e) => update('name', e.target.value)}
            placeholder="Jim Bot Fund"
            required
          />
        </Field>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <CurrencySelect
            id="valuated-currency"
            value={formData.currency}
            onChange={(currency) =>
              setFormData((current) => ({ ...current, currency }))
            }
          />
          <AssetCategorySelect
            id="valuated-category"
            value={assetCategory}
            onChange={setAssetCategory}
          />
        </div>

        <DaysToLiquidityField
          id="valuated-liquidity"
          value={daysToLiquidity}
          onChange={setDaysToLiquidity}
        />

        <fieldset className="rounded-xl bg-surface-secondary p-4">
          <legend className="float-left w-full text-[13px] font-semibold text-foreground">
            Initial valuation ({formData.currency})
          </legend>
          <div className="clear-left grid grid-cols-1 gap-3 pt-3 sm:grid-cols-2">
            <Field>
              <FieldLabel htmlFor="valuated-value" className="text-[11px]">
                Value ({symbol})
              </FieldLabel>
              <Input
                id="valuated-value"
                type="number"
                value={formData.initialValue}
                onChange={(e) => update('initialValue', e.target.value)}
                placeholder="10000"
                step="0.00001"
                min="0"
                required
              />
            </Field>
            <Field>
              <FieldLabel htmlFor="valuated-date" className="text-[11px]">
                Date
              </FieldLabel>
              <Input
                id="valuated-date"
                type="date"
                value={formData.initialDate}
                onChange={(e) => update('initialDate', e.target.value)}
                max={todayIso()}
                required
              />
            </Field>
          </div>
          <Field className="mt-2">
            <FieldLabel htmlFor="valuated-note" className="text-[11px]">
              Note (optional)
            </FieldLabel>
            <Input
              id="valuated-note"
              value={formData.note}
              onChange={(e) => update('note', e.target.value)}
              placeholder="Initial deposit valuation"
            />
          </Field>
        </fieldset>

        <aside className="rounded-xl bg-surface-secondary px-4 py-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            The initial valuation (when positive) also records your initial
            contribution automatically so net invested capital is tracked from
            day one. Record later valuations and deposits/withdrawals when
            editing to compute real annualized return (XIRR). Currency stays
            fixed after creation.
          </p>
        </aside>

        <FormError error={error} />

        <LoadingButton
          type="submit"
          loading={loading}
          loadingText="Adding..."
          className="w-full"
        >
          Add Product
        </LoadingButton>
      </FieldGroup>
    </form>
  );
}
