/**
 * Action footer bar (History, Edit, Delete) rendered at the bottom of a product card.
 *
 * @module components/products/product-card-actions
 */

'use client';

import { Button, Card } from '@heroui/react';
import { Eye, PencilSimple, TrashSimple } from '@phosphor-icons/react';
import type { FinancialProduct } from '@/lib/domain/models/product.types';

interface ProductCardActionsProps {
  product: FinancialProduct;
  nameId: string;
  onView?: (product: FinancialProduct) => void;
  onEdit?: (product: FinancialProduct) => void;
  onDelete?: (product: FinancialProduct) => void;
}

/**
 * Renders the History, Edit, and Delete buttons for a product card footer.
 *
 * @param props - Holding, heading id for aria-describedby, and optional action handlers
 * @returns Card footer when at least one action is provided, or null
 */
export function ProductCardActions({
  product,
  nameId,
  onView,
  onEdit,
  onDelete,
}: ProductCardActionsProps) {
  if (!onView && !onEdit && !onDelete) return null;

  return (
    <Card.Footer className="mx-6 px-0 py-2.5">
      <div
        className="flex w-full flex-wrap items-center gap-1"
        role="group"
        aria-label={`Actions for ${product.name}`}
      >
        {onView && (
          <Button
            variant="ghost"
            size="sm"
            onPress={() => onView(product)}
            aria-label="View product history"
            aria-describedby={nameId}
            className="mr-auto min-h-11 gap-2 rounded-xl text-xs font-medium"
          >
            <Eye aria-hidden size={16} />
            History
          </Button>
        )}
        {onEdit && (
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            onPress={() => onEdit(product)}
            aria-label="Edit product"
            aria-describedby={nameId}
            className="min-h-11 min-w-11 rounded-xl"
          >
            <PencilSimple aria-hidden size={16} />
          </Button>
        )}
        {onDelete && (
          <Button
            variant="ghost"
            size="sm"
            isIconOnly
            onPress={() => onDelete(product)}
            aria-label="Delete product"
            aria-describedby={nameId}
            className="min-h-11 min-w-11 rounded-xl text-muted-foreground hover:text-loss"
          >
            <TrashSimple aria-hidden size={16} />
          </Button>
        )}
      </div>
    </Card.Footer>
  );
}
