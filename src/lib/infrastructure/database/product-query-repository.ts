/** Query, update, and delete repository operations for financial products. */

import { prisma } from './prisma-client';
import { mapCustomData, mapValuatedData } from './product-mappers';
import type {
  FinancialProduct,
  UpdateProductQuantityInput,
} from '@/lib/domain/models/product.types';

/** Finds one product with its type-specific data, or null. */
export async function findProductById(
  productId: string,
): Promise<FinancialProduct | null> {
  const product = await prisma.financialProduct.findUnique({
    where: { id: productId },
    include: {
      yahoo: true,
      custom: { include: { contributions: true } },
      valuated: { include: { valuations: true, contributions: true } },
    },
  });
  if (!product) return null;
  if (product.type === 'YAHOO_FINANCE' && product.yahoo) {
    return { ...product, type: 'YAHOO_FINANCE', yahoo: product.yahoo };
  }
  if (product.type === 'CUSTOM' && product.custom) {
    return {
      ...product,
      type: 'CUSTOM',
      custom: mapCustomData(product.custom),
    };
  }
  if (product.type === 'VALUATED' && product.valuated) {
    return {
      ...product,
      type: 'VALUATED',
      valuated: mapValuatedData(product.valuated),
    };
  }
  return null;
}

/** Returns all products with embedded contributions and valuations, newest first. */
export async function findAllProducts(): Promise<FinancialProduct[]> {
  const products = await prisma.financialProduct.findMany({
    include: {
      yahoo: true,
      custom: { include: { contributions: true } },
      valuated: { include: { valuations: true, contributions: true } },
    },
    orderBy: { createdAt: 'desc' },
  });
  return products.map((product): FinancialProduct => {
    if (product.type === 'YAHOO_FINANCE' && product.yahoo) {
      return { ...product, type: 'YAHOO_FINANCE', yahoo: product.yahoo };
    }
    if (product.type === 'VALUATED' && product.valuated) {
      return {
        ...product,
        type: 'VALUATED',
        valuated: mapValuatedData(product.valuated),
      };
    }
    return {
      ...product,
      type: 'CUSTOM',
      custom: mapCustomData(product.custom!),
    };
  });
}

/** Updates quantity and returns the refreshed product. */
export async function updateProductQuantity(
  input: UpdateProductQuantityInput,
): Promise<FinancialProduct> {
  await prisma.financialProduct.update({
    where: { id: input.productId },
    data: { quantity: input.quantity },
  });
  const product = await findProductById(input.productId);
  if (!product) throw new Error('Product not found after update');
  return product;
}

/** Deletes a product and its cascaded type-specific records. */
export async function deleteProduct(productId: string): Promise<void> {
  await prisma.financialProduct.delete({ where: { id: productId } });
}
