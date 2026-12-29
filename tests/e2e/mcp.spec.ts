/**
 * E2E test for the simple-finance MCP server.
 * Single connect() per describe block to avoid paying the MCP
 * initialize/notifications handshake on every test.
 * @module tests/e2e/mcp.spec
 */

import { test, expect, request } from '@playwright/test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';

import { loginTestUser } from './auth-helper';
import { oauthTokens } from './oauth-helper';

const MCP_URL = 'http://localhost:3000/api/mcp/mcp';
let TOKEN: string;

const TOOL_NAMES = [
  'list_assets',
  'get_asset',
  'add_yahoo_asset',
  'add_custom_asset',
  'update_yahoo_asset',
  'update_custom_asset',
  'delete_asset',
  'add_custom_contribution',
  'add_valuated_asset',
  'add_valuated_contribution',
  'add_valuation',
  'update_custom_contribution',
  'update_valuated_asset',
  'update_valuated_contribution',
  'update_valuation',
  'delete_custom_contribution',
  'delete_valuated_contribution',
  'delete_valuation',
];

function parseToolJson<T>(result: unknown): T {
  const content = (
    result as { content?: Array<{ type: string; text?: string }> }
  ).content;
  const text = content?.find((c) => c.type === 'text')?.text;
  expect(text, 'tool returned no text content').toBeTruthy();
  return JSON.parse(text!) as T;
}

test('MCP rejects missing or wrong bearer tokens with 401', async () => {
  const ctx = await request.newContext();
  try {
    const noAuth = await ctx.post(MCP_URL, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
      },
      data: { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} },
    });
    expect(noAuth.status()).toBe(401);

    const badAuth = await ctx.post(MCP_URL, {
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json, text/event-stream',
        Authorization: 'Bearer not-the-real-token',
      },
      data: { jsonrpc: '2.0', id: 1, method: 'tools/list', params: {} },
    });
    expect(badAuth.status()).toBe(401);
  } finally {
    await ctx.dispose();
  }
});

test('MCP exposes catalog and supports add/list/update/delete for both asset types', async () => {
  const context = await request.newContext();
  await loginTestUser(context);
  TOKEN = (await oauthTokens(context)).access_token;
  await context.dispose();
  const transport = new StreamableHTTPClientTransport(new URL(MCP_URL), {
    requestInit: { headers: { Authorization: `Bearer ${TOKEN}` } },
  });
  const client = new Client({ name: 'e2e', version: '0.0.0' });
  await client.connect(transport);

  try {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual([...TOOL_NAMES].sort());

    const today = new Date().toISOString().slice(0, 10);
    const stamp = Date.now();

    const yahoo = parseToolJson<{
      id: string;
      type: 'YAHOO_FINANCE';
      yahoo: { symbol: string; purchasePrice: number };
    }>(
      await client.callTool({
        name: 'add_yahoo_asset',
        arguments: {
          name: `MCP E2E Yahoo ${stamp}`,
          symbol: 'aapl',
          quantity: 3,
          purchasePrice: 150,
          purchaseDate: today,
          assetCategory: 'STOCKS',
          daysToLiquidity: 2,
        },
      }),
    );
    expect(yahoo.type).toBe('YAHOO_FINANCE');
    expect(yahoo.yahoo.symbol).toBe('AAPL');

    const custom = parseToolJson<{
      id: string;
      type: 'CUSTOM';
      custom: {
        annualReturnRate: number;
        currency: string;
        contributions: Array<{ amount: number; amountEur: number | null }>;
      };
    }>(
      await client.callTool({
        name: 'add_custom_asset',
        arguments: {
          name: `MCP E2E Custom ${stamp}`,
          annualReturnRate: 0.05,
          firstMovementAmount: 1000,
          firstMovementDate: today,
          currency: 'EUR',
          assetCategory: 'CASH',
          daysToLiquidity: 0,
        },
      }),
    );
    expect(custom.type).toBe('CUSTOM');
    expect(custom.custom.currency).toBe('EUR');
    expect(custom.custom.contributions[0]?.amount).toBeCloseTo(1000, 2);
    expect(custom.custom.contributions[0]?.amountEur).toBeCloseTo(1000, 2);

    const list = parseToolJson<Array<{ id: string }>>(
      await client.callTool({ name: 'list_assets', arguments: {} }),
    );
    const ids = new Set(list.map((p) => p.id));
    expect(ids.has(yahoo.id)).toBe(true);
    expect(ids.has(custom.id)).toBe(true);

    const fetched = parseToolJson<{ id: string } | null>(
      await client.callTool({
        name: 'get_asset',
        arguments: { id: yahoo.id },
      }),
    );
    expect(fetched?.id).toBe(yahoo.id);

    const updated = parseToolJson<{ custom: { annualReturnRate: number } }>(
      await client.callTool({
        name: 'update_custom_asset',
        arguments: {
          id: custom.id,
          name: `MCP E2E Custom ${stamp} (renamed)`,
          annualReturnRate: 0.07,
          assetCategory: 'CASH',
          daysToLiquidity: 3,
        },
      }),
    );
    expect(updated.custom.annualReturnRate).toBeCloseTo(0.07, 4);

    const contribution = parseToolJson<{
      id: string;
      amount: number;
      amountEur: number | null;
    }>(
      await client.callTool({
        name: 'add_custom_contribution',
        arguments: {
          assetId: custom.id,
          amount: 500,
          date: today,
          note: 'Monthly deposit',
        },
      }),
    );
    expect(contribution.amount).toBe(500);
    expect(contribution.amountEur).toBe(500);

    const updatedContribution = parseToolJson<{
      id: string;
      amount: number;
      amountEur: number | null;
    }>(
      await client.callTool({
        name: 'update_custom_contribution',
        arguments: {
          id: contribution.id,
          amount: -100,
          date: today,
          note: 'Withdrawal',
        },
      }),
    );
    expect(updatedContribution.amount).toBe(-100);
    expect(updatedContribution.amountEur).toBe(-100);

    const deletedContribution = parseToolJson<{ deleted: string }>(
      await client.callTool({
        name: 'delete_custom_contribution',
        arguments: { id: contribution.id },
      }),
    );
    expect(deletedContribution.deleted).toBe(contribution.id);

    for (const id of [yahoo.id, custom.id]) {
      const deleted = parseToolJson<{ deleted: string }>(
        await client.callTool({ name: 'delete_asset', arguments: { id } }),
      );
      expect(deleted.deleted).toBe(id);
    }

    const after = parseToolJson<Array<{ id: string }>>(
      await client.callTool({ name: 'list_assets', arguments: {} }),
    );
    const remaining = new Set(after.map((p) => p.id));
    expect(remaining.has(yahoo.id)).toBe(false);
    expect(remaining.has(custom.id)).toBe(false);
  } finally {
    await transport.close();
  }
});
