/**
 * Inline list of dated valuations for a valuated product with add/edit/delete
 * actions and live implied annualized return (CAGR) readout.
 *
 * @module components/products/valuated-valuations
 */

'use client';

import { Plus } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { currencySymbol } from '@/components/products/currency-options';
import { FormError } from '@/components/products/form-actions';
import { ValuationFormRow } from '@/components/products/valuation-form-row';
import { ValuationRow } from '@/components/products/valuation-row';
import { useValuationsEditor } from '@/components/products/use-valuations-editor';
import { computeValuatedRealAnnualReturn } from '@/lib/domain/services/valuated-product-calculator';
import type {
  ValuatedContribution,
  ValuatedValuation,
} from '@/lib/domain/models/product.types';

interface Props {
  valuatedProductDataId: string;
  currency: string;
  valuations: ValuatedValuation[];
  contributions?: ValuatedContribution[];
  onChanged: () => void;
  onItemsChange?: (items: ValuatedValuation[]) => void;
}

/**
 * Renders the dated valuations list, inline editor, and live annualized return.
 *
 * @param props - Parent valuated product id, currency, valuations, contributions, and callbacks
 * @returns Valuations list with CRUD actions and annualized return
 */
export function ValuatedValuations({
  valuatedProductDataId,
  currency,
  valuations,
  contributions = [],
  onChanged,
  onItemsChange,
}: Props) {
  const editor = useValuationsEditor({
    valuatedProductDataId,
    initial: valuations,
    onChanged,
    onItemsChange,
  });
  const symbol = currencySymbol(currency);
  const annualReturn = computeValuatedRealAnnualReturn(
    editor.items,
    contributions,
  );
  const returnLabel =
    contributions.length > 0
      ? `Real return (${currency})`
      : `Implied CAGR (${currency})`;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          Valuations ({editor.items.length}) · {currency}
        </h3>
        {editor.editing !== 'new' && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={editor.startNew}
            disabled={editor.busy}
          >
            <Plus aria-hidden size={16} weight="bold" /> Add valuation
          </Button>
        )}
      </div>

      <ul className="flex flex-col overflow-hidden rounded-xl bg-surface-secondary">
        {editor.editing === 'new' && (
          <li className="px-3 py-2">
            <ValuationFormRow
              form={editor.form}
              setForm={editor.setForm}
              symbol={symbol}
              onCancel={editor.cancel}
              onSave={editor.submit}
              busy={editor.busy}
            />
          </li>
        )}
        {editor.items.length === 0 && editor.editing !== 'new' && (
          <li className="px-3 py-3 text-xs text-muted-foreground">
            No valuations yet. Add the first dated valuation.
          </li>
        )}
        {editor.items.map((v) => (
          <li
            key={v.id}
            className="flex items-center justify-between px-3 py-2 text-sm"
          >
            {editor.editing === v.id ? (
              <ValuationFormRow
                form={editor.form}
                setForm={editor.setForm}
                symbol={symbol}
                onCancel={editor.cancel}
                onSave={editor.submit}
                busy={editor.busy}
              />
            ) : (
              <ValuationRow
                valuation={v}
                symbol={symbol}
                busy={editor.busy}
                onEdit={() => editor.startEdit(v)}
                onDelete={() => editor.remove(v.id)}
              />
            )}
          </li>
        ))}
        <li className="flex items-center justify-between bg-surface-secondary px-3 py-2 text-sm">
          <span className="font-semibold text-foreground">{returnLabel}</span>
          {annualReturn == null ? (
            <span className="text-xs text-muted-foreground">
              Need 2+ valuations
            </span>
          ) : (
            <span
              className={`font-semibold tabular-nums ${
                annualReturn >= 0 ? 'text-gain' : 'text-loss'
              }`}
            >
              {annualReturn >= 0 ? '+' : ''}
              {(annualReturn * 100).toFixed(2)}% / yr
            </span>
          )}
        </li>
      </ul>

      <FormError error={editor.error} />
    </div>
  );
}
