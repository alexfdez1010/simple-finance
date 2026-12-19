/**
 * Cash-flow normalization and contribution sorting helpers for valuated products.
 *
 * @module domain/services/valuated-xirr-flows
 */

const MS_PER_DAY = 86_400_000;
const DAYS_PER_YEAR = 365;
const ZERO_EPS = 1e-12;

/** Minimal dated contribution shape accepted by valuated math helpers. */
export interface ValuatedContributionLike {
  id?: string;
  amount: number;
  date: Date | string;
  createdAt?: Date | string;
}

/** Minimal terminal valuation shape accepted by the XIRR solver. */
export interface TerminalValuationLike {
  value: number;
  date: Date | string;
}

/** Cash flow normalized to years before the final non-zero flow. */
export interface NormalizedFlow {
  amount: number;
  years: number;
}

/** Converts a Date or ISO string to epoch milliseconds, or 0/NaN as appropriate. */
function toTimeMs(value: Date | string | undefined): number {
  if (value === undefined) return 0;
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

/**
 * Sorts valuated contributions chronologically ascending by `date`, tie-broken
 * deterministically by `createdAt` ascending and then `id` ascending.
 * Never mutates the input array.
 *
 * @param contributions - Unsorted contributions
 * @returns New chronologically ordered array
 */
export function sortValuatedContributions<T extends ValuatedContributionLike>(
  contributions: readonly T[],
): T[] {
  return [...contributions].sort((a, b) => {
    const dateDiff = toTimeMs(a.date) - toTimeMs(b.date);
    if (dateDiff !== 0) return dateDiff;
    const createdDiff = toTimeMs(a.createdAt) - toTimeMs(b.createdAt);
    if (createdDiff !== 0) return createdDiff;
    return (a.id ?? '').localeCompare(b.id ?? '');
  });
}

/**
 * Sums signed contribution amounts in the product's native currency.
 * Positive values are deposits and negative values are withdrawals.
 *
 * @param contributions - Dated contributions
 * @returns Net contributed amount in product currency
 */
export function calculateValuatedNetInvested(
  contributions: readonly ValuatedContributionLike[],
): number {
  return contributions.reduce((sum, c) => sum + c.amount, 0);
}

/**
 * Builds day-aggregated cash flows from dated contributions up to the latest
 * valuation date plus the terminal valuation, normalized to years before the
 * last non-zero cash flow.
 *
 * @param contributions - Signed contributions (positive deposit, negative withdrawal)
 * @param latestValuation - Latest recorded asset valuation
 * @returns Normalized non-zero cash flows, or null when inputs are degenerate
 */
export function buildNormalizedFlows(
  contributions: readonly ValuatedContributionLike[],
  latestValuation: TerminalValuationLike,
): NormalizedFlow[] | null {
  const endMs = toTimeMs(latestValuation.date);
  if (
    !Number.isFinite(endMs) ||
    !Number.isFinite(latestValuation.value) ||
    latestValuation.value < 0
  ) {
    return null;
  }

  const byDay = new Map<number, { timeMs: number; amount: number }>();
  const addFlow = (ms: number, amount: number) => {
    const dayKey = Math.floor(ms / MS_PER_DAY);
    const existing = byDay.get(dayKey);
    if (existing) {
      existing.amount += amount;
      if (ms > existing.timeMs) existing.timeMs = ms;
    } else {
      byDay.set(dayKey, { timeMs: ms, amount });
    }
  };

  for (const c of contributions) {
    const ms = toTimeMs(c.date);
    if (
      !Number.isFinite(ms) ||
      !Number.isFinite(c.amount) ||
      c.amount === 0 ||
      ms > endMs
    ) {
      continue;
    }
    addFlow(ms, -c.amount);
  }
  addFlow(endMs, latestValuation.value);

  const flows = Array.from(byDay.values())
    .filter((f) => Math.abs(f.amount) > ZERO_EPS)
    .sort((a, b) => a.timeMs - b.timeMs);

  if (flows.length < 2) return null;
  if (!flows.some((f) => f.amount < 0) || !flows.some((f) => f.amount > 0)) {
    return null;
  }

  const firstMs = flows[0].timeMs;
  const lastMs = flows[flows.length - 1].timeMs;
  if ((endMs - firstMs) / MS_PER_DAY <= 0) return null;
  if ((lastMs - firstMs) / MS_PER_DAY <= 0) return null;

  return flows.map((f) => ({
    amount: f.amount,
    years: (lastMs - f.timeMs) / MS_PER_DAY / DAYS_PER_YEAR,
  }));
}
