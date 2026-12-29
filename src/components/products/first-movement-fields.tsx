/**
 * First-movement input group for the custom-product create form.
 * The amount, date and optional note are persisted as the product's first
 * contribution in the chosen currency (no EUR conversion).
 *
 * @module components/products/first-movement-fields
 */

'use client';

import { Input } from '@/components/ui/input';
import { Field, FieldLabel } from '@/components/ui/field';

interface Props {
  currency: string;
  symbol: string;
  amount: string;
  date: string;
  note: string;
  maxDate: string;
  onChange: (field: 'amount' | 'date' | 'note', value: string) => void;
}

/**
 * Groups the initial contribution's controlled inputs in its native currency.
 * @param props - Current field values, allowed date boundary, and change callback.
 * @returns Labelled fields; edits notify the parent without persisting a movement.
 * The optional note may be empty; native amount/date validation stays intact.
 */
export function FirstMovementFields({
  currency,
  symbol,
  amount,
  date,
  note,
  maxDate,
  onChange,
}: Props) {
  return (
    <fieldset className="rounded-xl bg-surface-secondary p-4">
      <legend className="float-left w-full text-[13px] font-semibold text-foreground">
        First movement ({currency})
      </legend>
      <div className="clear-left grid pt-3 grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="custom-investment" className="text-[11px]">
            Amount ({symbol})
          </FieldLabel>
          <Input
            id="custom-investment"
            type="number"
            value={amount}
            onChange={(e) => onChange('amount', e.target.value)}
            placeholder="10000"
            step="0.00001"
            min="0"
            required
          />
        </Field>
        <Field>
          <FieldLabel htmlFor="custom-date" className="text-[11px]">
            Date
          </FieldLabel>
          <Input
            id="custom-date"
            type="date"
            value={date}
            onChange={(e) => onChange('date', e.target.value)}
            max={maxDate}
            required
          />
        </Field>
      </div>
      <Field className="mt-2">
        <FieldLabel htmlFor="custom-note" className="text-[11px]">
          Note (optional)
        </FieldLabel>
        <Input
          id="custom-note"
          value={note}
          onChange={(e) => onChange('note', e.target.value)}
          placeholder="First deposit"
        />
      </Field>
    </fieldset>
  );
}
