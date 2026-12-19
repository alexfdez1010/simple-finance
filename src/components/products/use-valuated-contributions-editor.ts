/**
 * State and server-action hook for the inline valuated-product contributions
 * editor (positive deposits and negative withdrawals).
 *
 * @module components/products/use-valuated-contributions-editor
 */

'use client';

import { useState } from 'react';
import {
  addValuatedContributionAction,
  deleteValuatedContributionAction,
  updateValuatedContributionAction,
} from '@/lib/actions/valuated-contribution-actions';
import { sortValuatedContributions } from '@/lib/domain/services/valuated-product-calculator';
import type { ContributionFormState } from '@/components/products/contribution-form-row';
import type { ValuatedContribution } from '@/lib/domain/models/product.types';

const today = () => new Date().toISOString().split('T')[0];

const emptyForm = (): ContributionFormState => ({
  amount: '',
  date: today(),
  note: '',
});

const toFormState = (c: ValuatedContribution): ContributionFormState => ({
  amount: c.amount.toString(),
  date: new Date(c.date).toISOString().split('T')[0],
  note: c.note ?? '',
});

interface Options {
  valuatedProductDataId: string;
  initial: ValuatedContribution[];
  onChanged: () => void;
  onItemsChange?: (items: ValuatedContribution[]) => void;
}

/**
 * Provides full state management and CRUD callbacks for valuated-product
 * contributions (deposits > 0 and withdrawals < 0).
 *
 * @param options - Parent id, initial contributions, refresh & sync callbacks
 * @returns Editor state, form state, busy/error flags, and mutation handlers
 */
export function useValuatedContributionsEditor({
  valuatedProductDataId,
  initial,
  onChanged,
  onItemsChange,
}: Options) {
  const [items, setItems] = useState<ValuatedContribution[]>(() =>
    sortValuatedContributions(initial),
  );
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [form, setForm] = useState<ContributionFormState>(emptyForm());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  /** Replaces the local list and notifies optional parent state observers. */
  const applyItems = (
    updater: (prev: ValuatedContribution[]) => ValuatedContribution[],
  ) => {
    setItems((prev) => {
      const next = updater(prev);
      onItemsChange?.(next);
      return next;
    });
  };

  /** Opens the inline form for creating a new contribution. */
  const startNew = () => {
    setEditing('new');
    setForm(emptyForm());
    setError(null);
  };

  /** Opens the inline form pre-populated with an existing contribution. */
  const startEdit = (c: ValuatedContribution) => {
    setEditing(c.id);
    setForm(toFormState(c));
    setError(null);
  };

  /** Discards the active inline edit without mutating saved contributions. */
  const cancel = () => {
    setEditing(null);
    setError(null);
  };

  /** Validates and persists the active create or edit contribution form. */
  const submit = async () => {
    setBusy(true);
    setError(null);
    const amount = parseFloat(form.amount);
    if (!Number.isFinite(amount) || amount === 0) {
      setError('Amount must be a non-zero number');
      setBusy(false);
      return;
    }
    const date = new Date(form.date);
    const note = form.note.trim() || null;
    const isNew = editing === 'new';
    const result = isNew
      ? await addValuatedContributionAction(
          valuatedProductDataId,
          amount,
          date,
          note,
        )
      : await updateValuatedContributionAction(
          editing as string,
          amount,
          date,
          note,
        );
    setBusy(false);
    if (!result.success) {
      setError(result.error ?? 'Failed to save contribution');
      return;
    }
    const id = result.id ?? (editing as string);
    const next: ValuatedContribution = {
      id,
      amount,
      amountEur: null,
      date,
      note,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    applyItems((prev) =>
      sortValuatedContributions(
        isNew ? [...prev, next] : prev.map((c) => (c.id === id ? next : c)),
      ),
    );
    setEditing(null);
    onChanged();
  };

  /** Permanently deletes a contribution and refreshes derived totals. */
  const remove = async (id: string) => {
    setBusy(true);
    setError(null);
    const result = await deleteValuatedContributionAction(id);
    setBusy(false);
    if (!result.success) {
      setError(result.error ?? 'Failed to delete contribution');
      return;
    }
    applyItems((prev) => prev.filter((c) => c.id !== id));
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
