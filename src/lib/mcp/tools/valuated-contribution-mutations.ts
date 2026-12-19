/**
 * MCP mutation tools for signed contributions (deposits and withdrawals) on
 * valuated assets so agents can track real cash-flow-adjusted return (XIRR).
 *
 * @module lib/mcp/tools/valuated-contribution-mutations
 */

import 'server-only';
import { z } from 'zod';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { findProductById } from '@/lib/infrastructure/database/product-repository';
import { deleteValuatedContribution } from '@/lib/infrastructure/database/valuated-contribution-repository';
import {
  addValuatedContributionWithEurBasis,
  updateValuatedContributionWithEurBasis,
} from '@/lib/domain/services/valuated-contribution-write-service';
import { ok, valuatedContributionFields } from './shared';

/**
 * Registers valuated-asset contribution mutation tools on the MCP server.
 *
 * @param server - MCP server instance
 */
export function registerValuatedContributionTools(server: McpServer): void {
  server.registerTool(
    'add_valuated_contribution',
    {
      title: 'Add a valuated asset contribution',
      description:
        'Record a dated deposit (amount > 0) or withdrawal (amount < 0) on a valuated asset in its native currency. Used to separate real net invested capital from market gain and compute cash-flow-adjusted annualized return (XIRR).',
      inputSchema: {
        productId: z.string().min(1),
        ...valuatedContributionFields,
      },
    },
    async ({ productId, amount, date, note }) => {
      const product = await findProductById(productId);
      if (!product || product.type !== 'VALUATED') {
        throw new Error(`No valuated asset found with id ${productId}`);
      }
      const created = await addValuatedContributionWithEurBasis({
        valuatedProductDataId: product.valuated.id,
        amount,
        date: new Date(date),
        note: note ?? null,
      });
      return ok(created);
    },
  );

  server.registerTool(
    'update_valuated_contribution',
    {
      title: 'Update a valuated asset contribution',
      description:
        'Update an existing signed contribution on a valuated asset by `contributionId`. Recomputes its frozen historical EUR value.',
      inputSchema: {
        contributionId: z.string().min(1),
        ...valuatedContributionFields,
      },
    },
    async ({ contributionId, amount, date, note }) => {
      const updated = await updateValuatedContributionWithEurBasis({
        id: contributionId,
        amount,
        date: new Date(date),
        note: note ?? null,
      });
      return ok(updated);
    },
  );

  server.registerTool(
    'delete_valuated_contribution',
    {
      title: 'Delete a valuated asset contribution',
      description:
        'Permanently delete a valuated asset contribution by `contributionId`.',
      inputSchema: {
        contributionId: z.string().min(1),
      },
    },
    async ({ contributionId }) => {
      await deleteValuatedContribution(contributionId);
      return ok({ deleted: contributionId });
    },
  );
}
