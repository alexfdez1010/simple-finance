/**
 * Dialog for editing existing products
 * @module components/products/edit-product-dialog
 */

'use client';

import { Modal } from '@heroui/react';
import { Badge } from '@/components/ui/badge';
import { EditYahooForm } from '@/components/products/edit-yahoo-form';
import { EditCustomForm } from '@/components/products/edit-custom-form';
import { EditValuatedForm } from '@/components/products/edit-valuated-form';
import type { FinancialProduct } from '@/lib/domain/models/product.types';

interface EditProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  product: FinancialProduct | null;
}

/**
 * Edit product dialog that renders the appropriate form based on product type
 *
 * @param props - Dialog props with product data
 * @returns Dialog element
 */
export function EditProductDialog({
  open,
  onOpenChange,
  product,
}: EditProductDialogProps) {
  if (!product) return null;

  /** Dismisses only after the form confirms its write; closing keeps exit motion. */
  const handleSuccess = () => {
    onOpenChange(false);
  };

  const typeBadge =
    product.type === 'YAHOO_FINANCE'
      ? 'Yahoo Finance'
      : product.type === 'CUSTOM'
        ? 'Custom'
        : 'Valuated';

  return (
    <Modal>
      <Modal.Backdrop
        className="finance-dialog-backdrop"
        isOpen={open}
        onOpenChange={onOpenChange}
        variant="opaque"
      >
        <Modal.Container
          className="finance-dialog-motion"
          placement="center"
          scroll="inside"
          size="md"
        >
          <Modal.Dialog className="rounded-xl">
            <Modal.CloseTrigger aria-label="Close" />
            <Modal.Header className="pb-2">
              <div className="flex items-center gap-2">
                <Modal.Heading className="text-lg font-semibold tracking-tight">
                  Edit Product
                </Modal.Heading>
                <Badge variant="secondary">{typeBadge}</Badge>
              </div>
              <p className="truncate text-sm text-muted-foreground">
                {product.name}
              </p>
            </Modal.Header>
            <Modal.Body className="pt-3">
              {product.type === 'YAHOO_FINANCE' ? (
                <EditYahooForm product={product} onSuccess={handleSuccess} />
              ) : product.type === 'CUSTOM' ? (
                <EditCustomForm product={product} onSuccess={handleSuccess} />
              ) : (
                <EditValuatedForm product={product} onSuccess={handleSuccess} />
              )}
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
