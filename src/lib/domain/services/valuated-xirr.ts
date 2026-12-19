/**
 * Pure XIRR (money-weighted annualized return) solver for valuated products.
 *
 * Solves `sum_i cf_i * (1 + r)^((t_end - t_i) / 365) = 0` for `r > -1` in
 * log-return space (`z = ln(1 + r)`) using Newton-Raphson with a bracketed
 * bisection fallback so negative returns, high positive returns, deposits,
 * and withdrawals (including net invested <= 0) converge deterministically.
 *
 * @module domain/services/valuated-xirr
 */

import {
  buildNormalizedFlows,
  type NormalizedFlow,
  type TerminalValuationLike,
  type ValuatedContributionLike,
} from './valuated-xirr-flows';

export type { TerminalValuationLike, ValuatedContributionLike };

const MAX_EXP_ARG = 600;
const MAX_ABS_Z = 30;
const MAX_NEWTON_ITERS = 60;
const MAX_BISECT_ITERS = 100;
const TOLERANCE = 1e-11;
const RESIDUAL_TOLERANCE = 1e-6;

/** Evaluates `g(z) = sum cf_i * exp(z * y_i)` and its derivative safely. */
function evalLogRate(
  flows: readonly NormalizedFlow[],
  z: number,
): { f: number; df: number; absSum: number } | null {
  let f = 0;
  let df = 0;
  let absSum = 0;
  for (const flow of flows) {
    const arg = z * flow.years;
    if (!Number.isFinite(arg) || Math.abs(arg) > MAX_EXP_ARG) return null;
    const term = flow.amount * Math.exp(arg);
    f += term;
    df += term * flow.years;
    absSum += Math.abs(term);
  }
  if (!Number.isFinite(f) || !Number.isFinite(df) || !Number.isFinite(absSum)) {
    return null;
  }
  return { f, df, absSum };
}

/** Attempts Newton-Raphson convergence starting at `z = 0`. */
function solveNewton(
  flows: readonly NormalizedFlow[],
  zBound: number,
): number | null {
  let z = 0;
  for (let i = 0; i < MAX_NEWTON_ITERS; i += 1) {
    const ev = evalLogRate(flows, z);
    if (!ev) return null;
    if (Math.abs(ev.f) <= TOLERANCE * Math.max(1, ev.absSum)) return z;
    if (Math.abs(ev.df) <= 1e-18) return null;
    const step = Math.max(-2, Math.min(2, ev.f / ev.df));
    const next = z - step;
    if (!Number.isFinite(next) || Math.abs(next) > zBound) return null;
    if (Math.abs(step) <= TOLERANCE) return next;
    z = next;
  }
  return null;
}

/** Scans outward from `z = 0` for the nearest sign-change bracket and bisects. */
function solveBisection(
  flows: readonly NormalizedFlow[],
  zBound: number,
): number | null {
  const grid = [0.05, 0.1, 0.25, 0.5, 1, 2, 4, 8, 16, zBound].filter(
    (v, idx, arr) => v <= zBound && arr.indexOf(v) === idx,
  );
  let lo: number | null = null;
  let hi: number | null = null;
  let fLo = 0;
  let prev = 0;

  for (const step of grid) {
    for (const [a, b] of [
      [prev, step],
      [-step, -prev],
    ]) {
      const evA = evalLogRate(flows, a);
      const evB = evalLogRate(flows, b);
      if (!evA || !evB) continue;
      if (evA.f === 0) return a;
      if (evB.f === 0) return b;
      if ((evA.f < 0 && evB.f > 0) || (evA.f > 0 && evB.f < 0)) {
        lo = a;
        hi = b;
        fLo = evA.f;
        break;
      }
    }
    if (lo !== null) break;
    prev = step;
  }

  if (lo === null || hi === null) return null;
  let left: number = lo;
  let right: number = hi;
  for (let i = 0; i < MAX_BISECT_ITERS; i += 1) {
    const mid: number = (left + right) / 2;
    const ev = evalLogRate(flows, mid);
    if (!ev) return null;
    if (
      Math.abs(ev.f) <= TOLERANCE * Math.max(1, ev.absSum) ||
      right - left <= TOLERANCE
    ) {
      return mid;
    }
    if ((fLo < 0 && ev.f < 0) || (fLo > 0 && ev.f > 0)) {
      left = mid;
      fLo = ev.f;
    } else {
      right = mid;
    }
  }
  return (left + right) / 2;
}

/**
 * Computes the cash-flow-adjusted annualized return (XIRR) for a valuated
 * product in its native currency given dated contributions and a terminal
 * valuation.
 *
 * Contributions with `date > latestValuation.date` are excluded. When only a
 * single initial deposit and later terminal valuation exist, the result equals
 * exact CAGR `(V1 / V0) ** (365 / days) - 1`.
 *
 * @param contributions - Signed dated deposits (> 0) and withdrawals (< 0)
 * @param latestValuation - Terminal asset valuation (value >= 0, date)
 * @returns Annualized return as a decimal (`> -1`), or null if unsolvable
 */
export function computeValuatedXirr(
  contributions: readonly ValuatedContributionLike[],
  latestValuation: TerminalValuationLike,
): number | null {
  const flows = buildNormalizedFlows(contributions, latestValuation);
  if (!flows) return null;

  if (flows.length === 2) {
    const ratio = -flows[1].amount / flows[0].amount;
    if (!Number.isFinite(ratio) || ratio <= 0) return null;
    const rate = Math.pow(ratio, 1 / flows[0].years) - 1;
    return Number.isFinite(rate) && rate > -1 ? rate : null;
  }

  const zBound = Math.min(MAX_ABS_Z, MAX_EXP_ARG / flows[0].years);
  const z = solveNewton(flows, zBound) ?? solveBisection(flows, zBound);
  if (z === null) return null;

  const check = evalLogRate(flows, z);
  if (
    !check ||
    Math.abs(check.f) / Math.max(1, check.absSum) > RESIDUAL_TOLERANCE
  ) {
    return null;
  }

  const rate = Math.expm1(z);
  return Number.isFinite(rate) && rate > -1 ? rate : null;
}
