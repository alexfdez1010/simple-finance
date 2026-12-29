'use client';

import { Button } from '@heroui/react';
import { Eye, PencilSimple, TrashSimple } from '@phosphor-icons/react';
import type { FinancialProduct } from '@/lib/domain/models/product.types';

/** Management callbacks shared by a holding row; each omitted callback hides its action. */
export interface ProductActionHandlers {
  onEdit?: (product: FinancialProduct) => void;
  onDelete?: (product: FinancialProduct) => void;
  onView?: (product: FinancialProduct) => void;
}

/**
 * Groups the available management actions for one holding.
 * @param props - Holding, the id of its visible name, and optional callbacks.
 * @returns Touch-sized buttons described by the holding name, or nothing without callbacks.
 * Mutations stay in the workspace; this group only reports the selected holding.
 */
export function ProductCardActions({
  product,
  nameId,
  onEdit,
  onDelete,
  onView,
}: ProductActionHandlers & { product: FinancialProduct; nameId: string }) {
  const actions = [
    { label: 'View product history', icon: Eye, run: onView },
    { label: 'Edit product', icon: PencilSimple, run: onEdit },
    { label: 'Delete product', icon: TrashSimple, run: onDelete },
  ];
  if (!actions.some(({ run }) => run)) return null;
  return (
    <div
      className="flex items-center"
      role="group"
      aria-label={`Actions for ${product.name}`}
    >
      {actions.map(
        ({ label, icon: Icon, run }) =>
          run && (
            <Button
              key={label}
              variant="ghost"
              size="sm"
              isIconOnly
              onPress={() => run(product)}
              aria-label={label}
              aria-describedby={nameId}
              className={`min-h-11 min-w-11 rounded-xl text-muted-foreground ${run === onDelete ? 'hover:text-loss' : 'hover:text-foreground'}`}
            >
              <Icon aria-hidden size={18} />
            </Button>
          ),
      )}
    </div>
  );
}
