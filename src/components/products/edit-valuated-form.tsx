/**
 * Valuated product edit form. Edits product metadata (name, category,
 * liquidity) and embeds the dated valuations editor with full CRUD.
 * Currency is fixed at creation and shown read-only.
 *
 * @module components/products/edit-valuated-form
 */

'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { updateValuatedProductAction } from '@/lib/actions/valuated-product-actions';
import { Input } from '@/components/ui/input';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { FormError, LoadingButton } from '@/components/products/form-actions';
import { currencySymbol } from '@/components/products/currency-options';
import { AssetCategorySelect } from '@/components/products/asset-category-select';
import { DaysToLiquidityField } from '@/components/products/days-to-liquidity-field';
import { ValuatedContributions } from '@/components/products/valuated-contributions';
import { ValuatedValuations } from '@/components/products/valuated-valuations';
import type { ValuatedProduct } from '@/lib/domain/models/product.types';
import type { AssetCategory } from '@/lib/domain/models/asset-category';

interface EditValuatedFormProps {
  product: ValuatedProduct;
  onSuccess?: () => void;
}

/**
 * Edit form for valuated products and their dated valuation history.
 *
 * @param props - Valuated product to edit and optional success callback
 * @returns Metadata form plus embedded valuations editor
 */
export function EditValuatedForm({
  product,
  onSuccess,
}: EditValuatedFormProps) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState(product.name);
  const [assetCategory, setAssetCategory] = useState<AssetCategory>(
    product.assetCategory,
  );
  const [daysToLiquidity, setDaysToLiquidity] = useState(
    product.daysToLiquidity.toString(),
  );
  const [liveValuations, setLiveValuations] = useState(
    product.valuated.valuations,
  );
  const [liveContributions, setLiveContributions] = useState(
    product.valuated.contributions,
  );
  const currency = product.valuated.currency;
  const symbol = currencySymbol(currency);

  /** Persists updated product metadata. */
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const result = await updateValuatedProductAction(
        product.id,
        name,
        assetCategory,
        parseInt(daysToLiquidity, 10) || 0,
      );
      if (!result.success) {
        throw new Error(result.error || 'Failed to update product');
      }
      onSuccess?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update');
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6">
      <form onSubmit={handleSubmit}>
        <FieldGroup className="gap-4">
          <Field>
            <FieldLabel htmlFor="edit-valuated-name">Product Name</FieldLabel>
            <Input
              id="edit-valuated-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </Field>

          <AssetCategorySelect
            id="edit-valuated-category"
            value={assetCategory}
            onChange={setAssetCategory}
          />

          <DaysToLiquidityField
            id="edit-valuated-liquidity"
            value={daysToLiquidity}
            onChange={setDaysToLiquidity}
          />

          <Field>
            <FieldLabel htmlFor="edit-valuated-currency">Currency</FieldLabel>
            <Input
              id="edit-valuated-currency"
              value={`${currency} (${symbol})`}
              readOnly
              aria-readonly
              className="cursor-not-allowed bg-surface-secondary"
            />
            <p className="text-[11px] text-muted-foreground">
              Currency is fixed at creation so recorded valuations cannot be
              silently reinterpreted.
            </p>
          </Field>

          <FormError error={error} />

          <LoadingButton
            type="submit"
            loading={submitting}
            loadingText="Updating..."
          >
            Update Product
          </LoadingButton>
        </FieldGroup>
      </form>

      <section className="pt-4">
        <ValuatedValuations
          valuatedProductDataId={product.valuated.id}
          currency={currency}
          valuations={product.valuated.valuations}
          contributions={liveContributions}
          onItemsChange={setLiveValuations}
          onChanged={() => router.refresh()}
        />
      </section>

      <section className="pt-4">
        <ValuatedContributions
          valuatedProductDataId={product.valuated.id}
          currency={currency}
          contributions={product.valuated.contributions}
          valuations={liveValuations}
          onItemsChange={setLiveContributions}
          onChanged={() => router.refresh()}
        />
      </section>
    </div>
  );
}
