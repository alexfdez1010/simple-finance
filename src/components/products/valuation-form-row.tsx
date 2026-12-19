/**
 * Inline editor for a single dated valuation (value + date + note).
 * Reused for both creating new valuations and editing existing ones.
 *
 * @module components/products/valuation-form-row
 */

'use client';

import { useId } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Field, FieldLabel } from '@/components/ui/field';
import { LoadingButton } from '@/components/products/form-actions';

export interface ValuationFormState {
  value: string;
  date: string;
  note: string;
}

interface Props {
  form: ValuationFormState;
  setForm: (f: ValuationFormState) => void;
  symbol: string;
  onCancel: () => void;
  onSave: () => void;
  busy: boolean;
}

/** Returns today's UTC calendar date for the native date maximum. */
const todayIso = () => new Date().toISOString().split('T')[0];

/**
 * Renders a controlled valuation editor with accessible labels.
 *
 * @param props - Current fields, currency symbol, pending state and callbacks
 * @returns Responsive inputs and save/cancel controls
 */
export function ValuationFormRow({
  form,
  setForm,
  symbol,
  onCancel,
  onSave,
  busy,
}: Props) {
  const fieldId = useId();

  /** Updates a single valuation form field immutably. */
  const update = (field: keyof ValuationFormState, value: string) =>
    setForm({ ...form, [field]: value });

  return (
    <div className="flex min-w-0 w-full flex-col gap-2">
      <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
        <Field className="min-w-0">
          <FieldLabel htmlFor={`${fieldId}-value`} className="text-[11px]">
            Value ({symbol})
          </FieldLabel>
          <Input
            id={`${fieldId}-value`}
            className="min-h-11"
            type="number"
            value={form.value}
            onChange={(e) => update('value', e.target.value)}
            placeholder="10500"
            step="0.00001"
            min="0"
            disabled={busy}
            required
          />
        </Field>
        <Field className="min-w-0">
          <FieldLabel htmlFor={`${fieldId}-date`} className="text-[11px]">
            Date
          </FieldLabel>
          <Input
            id={`${fieldId}-date`}
            className="min-h-11"
            type="date"
            value={form.date}
            onChange={(e) => update('date', e.target.value)}
            max={todayIso()}
            disabled={busy}
            required
          />
        </Field>
      </div>
      <Field className="min-w-0">
        <FieldLabel htmlFor={`${fieldId}-note`} className="text-[11px]">
          Note (optional)
        </FieldLabel>
        <Input
          id={`${fieldId}-note`}
          className="min-h-11"
          value={form.note}
          onChange={(e) => update('note', e.target.value)}
          placeholder="Monthly portfolio mark"
          disabled={busy}
        />
      </Field>
      <div className="flex gap-2">
        <LoadingButton
          type="button"
          size="sm"
          className="min-h-11"
          onClick={onSave}
          disabled={busy || !form.value || !form.date}
          loading={busy}
          loadingText="Saving..."
        >
          Save
        </LoadingButton>
        <Button
          type="button"
          size="sm"
          className="min-h-11"
          variant="outline"
          onClick={onCancel}
          disabled={busy}
        >
          Cancel
        </Button>
      </div>
    </div>
  );
}
