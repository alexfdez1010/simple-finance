/**
 * SKILL.md and mcp.json builders for the simple-finance MCP server.
 * @module lib/mcp/skill
 */

import 'server-only';

const SKILL_NAME = 'simple-finance';

/**
 * Build the SKILL.md markdown describing the MCP server to an agent.
 *
 * @param serverUrl - Public URL of the MCP HTTP endpoint
 */
export function buildSkillMarkdown(serverUrl: string): string {
  return `---
name: ${SKILL_NAME}
description: Personal investment portfolio. Add, update, list and delete financial assets (Yahoo Finance tickers, custom fixed-rate products, and valuated assets with dated valuations) through the simple-finance MCP server. Activate when the user mentions logging an investment, recording a valuation, updating a holding, listing their portfolio, or removing an asset.
---

# Simple Finance

Connect using OAuth with your Simple Finance account. Approve access in the browser when prompted.

Investment-portfolio assistant backed by the \`${SKILL_NAME}\` MCP server at \`${serverUrl}\`.

The server exposes the following tools — discover their exact input schemas via the standard MCP \`tools/list\` call.

| Tool | Purpose |
|------|---------|
| \`list_assets\` | List every asset in the portfolio. |
| \`get_asset\` | Fetch one asset by id. |
| \`add_yahoo_asset\` | Create a Yahoo Finance asset tracked by ticker. |
| \`add_custom_asset\` | Create a custom fixed-rate asset. |
| \`update_yahoo_asset\` | Replace metadata of a Yahoo asset. |
| \`update_custom_asset\` | Replace metadata of a custom asset (currency is fixed at creation). |
| \`delete_asset\` | Permanently delete an asset by id. |
| \`add_custom_contribution\` | Append a deposit (positive) or withdrawal (negative) to a custom asset. |
| \`update_custom_contribution\` | Edit an existing contribution by id. |
| \`delete_custom_contribution\` | Remove a contribution by id. |
| \`add_valuated_asset\` | Create a valuated asset (e.g. an AI-managed investment) with an initial dated valuation and initial contribution. |
| \`update_valuated_asset\` | Replace metadata of a valuated asset (currency is fixed at creation). |
| \`add_valuation\` | Record a new dated total value for a valuated asset to track performance over time. |
| \`update_valuation\` | Edit an existing dated valuation by valuationId. |
| \`delete_valuation\` | Remove a dated valuation by valuationId. |
| \`add_valuated_contribution\` | Record a positive deposit or negative withdrawal on a valuated asset for real cash-flow-adjusted return (XIRR). |
| \`update_valuated_contribution\` | Edit an existing valuated asset contribution by contributionId. |
| \`delete_valuated_contribution\` | Remove a valuated asset contribution by contributionId. |

## Conventions

- Dates are \`YYYY-MM-DD\`. Default \`purchaseDate\` / \`firstMovementDate\` / \`initialDate\` / \`date\` to today (UTC) when the user omits one.
- Yahoo \`purchasePrice\` is per share, **in EUR**.
- Custom \`firstMovementAmount\` is in the given \`currency\` (one of EUR, USD, BTC, ETH, XAUT) and stored as the asset's first contribution. No EUR conversion happens at rest.
- Valuated assets track investments whose live price cannot be fetched automatically (such as AI-managed funds). Creating one with \`initialValue > 0\` automatically records both the initial valuation and initial positive contribution. Record total asset values via \`add_valuation\` and any later deposits (\`amount > 0\`) or withdrawals (\`amount < 0\`) via \`add_valuated_contribution\` so the app separates net invested capital from market gain and computes real cash-flow-adjusted annualized return (XIRR, falling back to CAGR without contributions) for profit projections and FIRE simulations.
- Currency is locked at creation; subsequent contributions, valuations, and updates are always in that same currency.
- Confirm destructive operations (\`delete_asset\`, \`delete_custom_contribution\`, \`delete_valuation\`, \`delete_valuated_contribution\`, \`update_*\`) before invoking.
`;
}

/**
 * Build the mcp.json snippet to register the server in an agent config.
 *
 * @param serverUrl - Public URL of the MCP HTTP endpoint
 */
export function buildMcpJson(serverUrl: string): string {
  return JSON.stringify(
    {
      mcpServers: {
        [SKILL_NAME]: {
          type: 'http',
          url: serverUrl,
        },
      },
    },
    null,
    2,
  );
}

export const SKILL_FILENAME = 'SKILL.md';
export const SKILL_CONFIG_FILENAME = 'simple-finance.mcp.json';
export { SKILL_NAME };
