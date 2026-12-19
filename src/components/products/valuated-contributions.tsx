/**
 * Inline list of signed contributions (positive deposits & negative withdrawals)
 * for a valuated product with add/edit/delete actions and live net-invested +
 * cash-flow-adjusted annualized return (XIRR) readout.
 *
 * @module components/products/valuated-contributions
 */

'use client';

import { Plus } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { currencySymbol } from '@/components/products/currency-options';
import { FormError } from '@/components/products/form-actions';
import { ContributionFormRow } from '@/components/products/contribution-form-row';
import { ContributionRow } from '@/components/products/contribution-row';
import { useValuatedContributionsEditor } from '@/components/products/use-valuated-contributions-editor';
import {
  calculateValuatedNetInvested,
  computeValuatedRealAnnualReturn,
} from '@/lib/domain/services/valuated-product-calculator';
import type {
  ValuatedContribution,
  ValuatedValuation,
} from '@/lib/domain/models/product.types';

interface Props {
  valuatedProductDataId: string;
  currency: string;
  contributions: ValuatedContribution[];
  valuations: ValuatedValuation[];
  onChanged: () => void;
  onItemsChange?: (items: ValuatedContribution[]) => void;
}

/**
 * Renders the signed contributions list, inline editor, net invested summary,
 * and live real annualized return (XIRR) readout for a valuated product.
 *
 * @param props - Parent id, currency, contributions, valuations, and callbacks
 * @returns Contributions list with full CRUD actions
 */
export function ValuatedContributions({
  valuatedProductDataId,
  currency,
  contributions,
  valuations,
  onChanged,
  onItemsChange,
}: Props) {
  const editor = useValuatedContributionsEditor({
    valuatedProductDataId,
    initial: contributions,
    onChanged,
    onItemsChange,
  });
  const symbol = currencySymbol(currency);
  const netInvested = Number(
    calculateValuatedNetInvested(editor.items).toFixed(8),
  );
  const realReturn = computeValuatedRealAnnualReturn(valuations, editor.items);

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold text-foreground">
          Contributions ({editor.items.length}) · {currency}
        </h3>
        {editor.editing !== 'new' && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={editor.startNew}
            disabled={editor.busy}
          >
            <Plus aria-hidden size={16} weight="bold" /> Add contribution
          </Button>
        )}
      </div>

      <p className="text-[11px] text-muted-foreground">
        Enter positive amounts for deposits and negative amounts for withdrawals
        so real gain and annualized return (XIRR) stay accurate.
      </p>

      <ul className="flex flex-col rounded-md bg-surface-secondary">
        {editor.items.length === 0 && editor.editing !== 'new' && (
          <li className="px-3 py-3 text-xs text-muted-foreground">
            No contributions yet. Add deposits or withdrawals to compute real
            cash-flow-adjusted return.
          </li>
        )}
        {editor.items.map((c) => (
          <li
            key={c.id}
            className="flex items-center justify-between px-3 py-2 text-sm"
          >
            {editor.editing === c.id ? (
              <ContributionFormRow
                form={editor.form}
                setForm={editor.setForm}
                symbol={symbol}
                onCancel={editor.cancel}
                onSave={editor.submit}
                busy={editor.busy}
              />
            ) : (
              <ContributionRow
                contribution={c}
                symbol={symbol}
                busy={editor.busy}
                onEdit={() => editor.startEdit(c)}
                onDelete={() => editor.remove(c.id)}
              />
            )}
          </li>
        ))}
        {editor.editing === 'new' && (
          <li className="px-3 py-2">
            <ContributionFormRow
              form={editor.form}
              setForm={editor.setForm}
              symbol={symbol}
              onCancel={editor.cancel}
              onSave={editor.submit}
              busy={editor.busy}
            />
          </li>
        )}
        {editor.items.length > 0 && (
          <li className="flex items-center justify-between bg-surface-secondary px-3 py-2 text-sm">
            <span className="font-semibold text-foreground">
              Net invested ({currency})
            </span>
            <span
              className={`font-mono font-semibold tabular-nums ${
                netInvested >= 0 ? 'text-gain' : 'text-loss'
              }`}
            >
              {netInvested >= 0 ? '+' : ''}
              {netInvested} {symbol}
            </span>
          </li>
        )}
        <li className="flex items-center justify-between bg-surface-secondary px-3 py-2 text-sm">
          <span className="font-semibold text-foreground">
            Real return (XIRR · {currency})
          </span>
          {realReturn == null ? (
            <span className="text-xs text-muted-foreground">
              Need 2+ dated points
            </span>
          ) : (
            <span
              className={`font-mono font-semibold tabular-nums ${
                realReturn >= 0 ? 'text-gain' : 'text-loss'
              }`}
            >
              {realReturn >= 0 ? '+' : ''}
              {(realReturn * 100).toFixed(2)}% / yr
            </span>
          )}
        </li>
      </ul>

      <FormError error={editor.error} />
    </div>
  );
}
