/**
 * Read-only display row for a single dated valuation.
 * Shows the asset value in the product currency, UTC date, optional note,
 * and edit/delete action buttons.
 *
 * @module components/products/valuation-row
 */

'use client';

import { PencilSimple, Trash } from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import type { ValuatedValuation } from '@/lib/domain/models/product.types';

interface Props {
  valuation: ValuatedValuation;
  symbol: string;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
}

/**
 * Renders a single valuation row in its native currency with edit/delete actions.
 *
 * @param props - Valuation record, currency symbol, busy state, and callbacks
 * @returns Valuation details and touch-sized edit/delete buttons
 */
export function ValuationRow({
  valuation: v,
  symbol,
  busy,
  onEdit,
  onDelete,
}: Props) {
  return (
    <>
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="break-all text-sm font-medium tabular-nums text-foreground">
          {v.value} {symbol}
        </span>
        <span className="text-[11px] text-muted-foreground [overflow-wrap:anywhere]">
          {new Date(v.date).toISOString().split('T')[0]}
          {v.note ? ` · ${v.note}` : ''}
        </span>
      </div>
      <div className="ml-2 flex shrink-0 gap-1">
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onEdit}
          disabled={busy}
          aria-label="Edit valuation"
          className="min-h-11 min-w-11"
        >
          <PencilSimple aria-hidden size={16} weight="bold" />
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="icon-xs"
          onClick={onDelete}
          disabled={busy}
          aria-label="Delete valuation"
          className="min-h-11 min-w-11 text-destructive hover:text-destructive"
        >
          <Trash aria-hidden size={16} weight="bold" />
        </Button>
      </div>
    </>
  );
}
