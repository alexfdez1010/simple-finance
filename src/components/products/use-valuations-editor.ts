/**
 * State and server-action hook for the inline dated valuations editor.
 * Encapsulates optimistic list updates so the rendering component stays lean.
 *
 * @module components/products/use-valuations-editor
 */

'use client';

import { useState } from 'react';
import {
  addValuationAction,
  deleteValuationAction,
  updateValuationAction,
} from '@/lib/actions/valuation-actions';
import { sortValuations } from '@/lib/domain/services/valuated-product-calculator';
import type { ValuationFormState } from '@/components/products/valuation-form-row';
import type { ValuatedValuation } from '@/lib/domain/models/product.types';

const today = () => new Date().toISOString().split('T')[0];

const emptyForm = (): ValuationFormState => ({
  value: '',
  date: today(),
  note: '',
});

const toFormState = (v: ValuatedValuation): ValuationFormState => ({
  value: v.value.toString(),
  date: new Date(v.date).toISOString().split('T')[0],
  note: v.note ?? '',
});

/** Sorts valuations newest-first for intuitive display in the editor list. */
const sortNewestFirst = (list: ValuatedValuation[]) =>
  sortValuations(list).reverse();

interface Options {
  valuatedProductDataId: string;
  initial: ValuatedValuation[];
  onChanged: () => void;
  onItemsChange?: (items: ValuatedValuation[]) => void;
}

/**
 * Provides full state management and CRUD callbacks for the valuations editor.
 *
 * @param options - Parent valuatedProductDataId, initial valuations, and callbacks
 * @returns Editor state, form state, busy/error flags, and mutation handlers
 */
export function useValuationsEditor({
  valuatedProductDataId,
  initial,
  onChanged,
  onItemsChange,
}: Options) {
  const [items, setItems] = useState<ValuatedValuation[]>(() =>
    sortNewestFirst(initial),
  );
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<ValuationFormState>(emptyForm());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Updates local items and notifies optional parent observers. */
  const applyItems = (
    updater: (prev: ValuatedValuation[]) => ValuatedValuation[],
  ) => {
    setItems((prev) => {
      const next = updater(prev);
      onItemsChange?.(next);
      return next;
    });
  };

  /** Opens the inline form for creating a new valuation. */
  const startNew = () => {
    setEditing('new');
    setForm(emptyForm());
    setError(null);
  };

  /** Opens the inline form pre-populated with an existing valuation. */
  const startEdit = (v: ValuatedValuation) => {
    setEditing(v.id);
    setForm(toFormState(v));
    setError(null);
  };

  /** Discards the active inline edit without mutating saved valuations. */
  const cancel = () => {
    setEditing(null);
    setError(null);
  };

  /** Validates and persists the active create or edit valuation form. */
  const submit = async () => {
    setBusy(true);
    setError(null);
    const value = parseFloat(form.value);
    if (Number.isNaN(value) || value < 0) {
      setError('Value must be a non-negative number');
      setBusy(false);
      return;
    }
    const date = new Date(form.date);
    const note = form.note.trim() || null;
    const isNew = editing === 'new';
    const result = isNew
      ? await addValuationAction(valuatedProductDataId, value, date, note)
      : await updateValuationAction(editing as string, value, date, note);
    setBusy(false);
    if (!result.success) {
      setError(result.error ?? 'Failed to save valuation');
      return;
    }
    const id = result.id ?? (editing as string);
    const next: ValuatedValuation = {
      id,
      value,
      valueEur: null,
      date,
      note,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    applyItems((prev) =>
      sortNewestFirst(
        isNew ? [...prev, next] : prev.map((v) => (v.id === id ? next : v)),
      ),
    );
    setEditing(null);
    onChanged();
  };

  /** Permanently deletes a valuation and refreshes derived totals. */
  const remove = async (id: string) => {
    setBusy(true);
    setError(null);
    const result = await deleteValuationAction(id);
    setBusy(false);
    if (!result.success) {
      setError(result.error ?? 'Failed to delete valuation');
      return;
    }
    applyItems((prev) => prev.filter((v) => v.id !== id));
    onChanged();
  };

  return {
    items,
    editing,
    form,
    setForm,
    busy,
    error,
    startNew,
    startEdit,
    cancel,
    submit,
    remove,
  };
}
