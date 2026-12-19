/**
 * MCP mutation tools for valuated assets and their dated valuations.
 * @module lib/mcp/tools/valuated-mutations
 */

import 'server-only';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { AssetCategory } from '@/lib/domain/models/asset-category';
import {
  findProductById,
  updateValuatedProduct,
} from '@/lib/infrastructure/database/product-repository';
import { deleteValuation } from '@/lib/infrastructure/database/valuation-repository';
import {
  addValuationWithEurBasis,
  createValuatedProductWithEurBasis,
  updateValuationWithEurBasis,
} from '@/lib/domain/services/valuated-product-write-service';
import {
  ok,
  valuatedCreateFields,
  valuatedUpdateFields,
  valuationFields,
} from './shared';

/**
 * Registers valuated asset and dated valuation mutation tools on the MCP server.
 *
 * @param server - MCP server instance
 */
export function registerValuatedMutationTools(server: McpServer): void {
  server.registerTool(
    'add_valuated_asset',
    {
      title: 'Add a valuated asset',
      description:
        'Create a valuated asset whose market return cannot be fetched automatically (e.g. an AI-managed fund). Records an initial dated valuation and (when initialValue > 0) an initial positive contribution. Record ongoing total values via add_valuation and subsequent deposits/withdrawals via add_valuated_contribution so real cash-flow-adjusted annualized return (XIRR) is computed accurately. Currency is locked at creation.',
      inputSchema: valuatedCreateFields,
    },
    async (input) => {
      const created = await createValuatedProductWithEurBasis({
        name: input.name,
        currency: input.currency ?? 'EUR',
        assetCategory: input.assetCategory as AssetCategory,
        daysToLiquidity: input.daysToLiquidity,
        initialValuation: {
          value: input.initialValue,
          date: new Date(input.initialDate),
          note: input.note ?? null,
        },
      });
      return ok(created);
    },
  );

  server.registerTool(
    'update_valuated_asset',
    {
      title: 'Update a valuated asset',
      description:
        'Update metadata (name, assetCategory, daysToLiquidity) of an existing valuated asset. Currency is fixed at creation. Valuations are managed via add_valuation / update_valuation / delete_valuation, and deposits/withdrawals via add_valuated_contribution / update_valuated_contribution / delete_valuated_contribution.',
      inputSchema: {
        id: z.string().min(1),
        ...valuatedUpdateFields,
      },
    },
    async ({ id, ...rest }) => {
      const updated = await updateValuatedProduct({
        productId: id,
        name: rest.name,
        assetCategory: rest.assetCategory as AssetCategory,
        daysToLiquidity: rest.daysToLiquidity,
      });
      return ok(updated);
    },
  );

  server.registerTool(
    'add_valuation',
    {
      title: 'Add a dated valuation',
      description:
        'Record a new dated total value for a valuated asset. `productId` is the FinancialProduct id; `value` is the total asset value in the product currency (>= 0) on `date` (YYYY-MM-DD).',
      inputSchema: {
        productId: z.string().min(1),
        ...valuationFields,
      },
    },
    async ({ productId, value, date, note }) => {
      const product = await findProductById(productId);
      if (!product || product.type !== 'VALUATED') {
        throw new Error(`No valuated asset found with id ${productId}`);
      }
      const created = await addValuationWithEurBasis({
        valuatedProductDataId: product.valuated.id,
        value,
        date: new Date(date),
        note: note ?? null,
      });
      return ok(created);
    },
  );

  server.registerTool(
    'update_valuation',
    {
      title: 'Update a dated valuation',
      description:
        'Update an existing valuation by its `valuationId`. Recomputes the frozen historical EUR value.',
      inputSchema: {
        valuationId: z.string().min(1),
        ...valuationFields,
      },
    },
    async ({ valuationId, value, date, note }) => {
      const updated = await updateValuationWithEurBasis({
        id: valuationId,
        value,
        date: new Date(date),
        note: note ?? null,
      });
      return ok(updated);
    },
  );

  server.registerTool(
    'delete_valuation',
    {
      title: 'Delete a dated valuation',
      description: 'Permanently delete a dated valuation by `valuationId`.',
      inputSchema: {
        valuationId: z.string().min(1),
      },
    },
    async ({ valuationId }) => {
      await deleteValuation(valuationId);
      return ok({ deleted: valuationId });
    },
  );
}
