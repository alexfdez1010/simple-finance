/**
 * Pure domain math for valuated products backed by discrete dated valuations
 * and optional signed cash-flow contributions.
 *
 * @module domain/services/valuated-product-calculator
 */

import { computeValuatedXirr } from './valuated-xirr';
import {
  calculateValuatedNetInvested,
  sortValuatedContributions,
  type ValuatedContributionLike,
} from './valuated-xirr-flows';

export {
  calculateValuatedNetInvested,
  computeValuatedXirr,
  sortValuatedContributions,
  type ValuatedContributionLike,
};

const MS_PER_DAY = 86_400_000;
const DAYS_PER_YEAR = 365;

/** Minimal valuation shape accepted by calculator functions. */
export interface ValuationLike {
  id?: string;
  value: number;
  date: Date | string;
  createdAt?: Date | string;
}

/** Converts a Date or ISO string to epoch milliseconds, or 0 when omitted. */
function toTimeMs(value: Date | string | undefined): number {
  if (value === undefined) return 0;
  return value instanceof Date ? value.getTime() : new Date(value).getTime();
}

/**
 * Sorts valuations chronologically ascending by `date`, tie-broken
 * deterministically by `createdAt` ascending and then `id` ascending.
 * Never mutates the input array.
 *
 * @param valuations - Unsorted valuations
 * @returns New chronologically ordered array
 */
export function sortValuations<T extends ValuationLike>(
  valuations: readonly T[],
): T[] {
  return [...valuations].sort((a, b) => {
    const dateDiff = toTimeMs(a.date) - toTimeMs(b.date);
    if (dateDiff !== 0) return dateDiff;
    const createdDiff = toTimeMs(a.createdAt) - toTimeMs(b.createdAt);
    if (createdDiff !== 0) return createdDiff;
    return (a.id ?? '').localeCompare(b.id ?? '');
  });
}

/**
 * Returns the earliest valuation in chronological order, or null when empty.
 *
 * @param valuations - Valuations in any order
 * @returns Earliest valuation or null
 */
export function getEarliestValuation<T extends ValuationLike>(
  valuations: readonly T[],
): T | null {
  if (valuations.length === 0) return null;
  return sortValuations(valuations)[0] ?? null;
}

/**
 * Returns the latest valuation in chronological order, or null when empty.
 *
 * @param valuations - Valuations in any order
 * @returns Latest valuation or null
 */
export function getLatestValuation<T extends ValuationLike>(
  valuations: readonly T[],
): T | null {
  if (valuations.length === 0) return null;
  const sorted = sortValuations(valuations);
  return sorted[sorted.length - 1] ?? null;
}

/**
 * Computes the annualized geometric return (CAGR) from the earliest positive
 * valuation to the latest positive valuation over elapsed days.
 *
 * @param valuations - Dated valuations in the product's native currency
 * @returns Annualized return as a decimal (e.g. 0.12 for +12%), or null
 */
export function computeValuatedAnnualReturn(
  valuations: readonly ValuationLike[],
): number | null {
  const positive = sortValuations(valuations).filter((v) => {
    const ms = toTimeMs(v.date);
    return Number.isFinite(ms) && Number.isFinite(v.value) && v.value > 0;
  });
  if (positive.length < 2) return null;

  const first = positive[0];
  const last = positive[positive.length - 1];
  const elapsedDays = (toTimeMs(last.date) - toTimeMs(first.date)) / MS_PER_DAY;
  if (!Number.isFinite(elapsedDays) || elapsedDays <= 0) return null;

  const cagr =
    Math.pow(last.value / first.value, DAYS_PER_YEAR / elapsedDays) - 1;
  return Number.isFinite(cagr) ? cagr : null;
}

/**
 * Computes the real annualized return in native currency. Uses XIRR against
 * the latest valuation when contributions exist, falling back to CAGR when
 * no contributions are recorded.
 *
 * @param valuations - Dated asset valuations
 * @param contributions - Optional signed dated contributions
 * @returns Annualized return as a decimal, or null when insufficient data
 */
export function computeValuatedRealAnnualReturn(
  valuations: readonly ValuationLike[],
  contributions: readonly ValuatedContributionLike[] = [],
): number | null {
  if (contributions.length > 0) {
    const latest = getLatestValuation(valuations);
    if (!latest) return null;
    return computeValuatedXirr(contributions, latest);
  }
  return computeValuatedAnnualReturn(valuations);
}

/**
 * Extrapolates a future value from a starting value and annualized return rate.
 *
 * @param latestValue - Starting non-negative value
 * @param annualReturn - Annualized return as a decimal (must be > -1)
 * @param daysAhead - Non-negative number of days to project forward
 * @returns Projected value, or null when inputs are invalid or overflow
 */
export function extrapolateValuatedValue(
  latestValue: number,
  annualReturn: number,
  daysAhead: number,
): number | null {
  if (
    !Number.isFinite(latestValue) ||
    latestValue < 0 ||
    !Number.isFinite(annualReturn) ||
    annualReturn <= -1 ||
    !Number.isFinite(daysAhead) ||
    daysAhead < 0
  ) {
    return null;
  }
  const projected =
    latestValue * Math.pow(1 + annualReturn, daysAhead / DAYS_PER_YEAR);
  return Number.isFinite(projected) ? projected : null;
}

/**
 * Extrapolates a valuation to a target date on or after the valuation's date.
 *
 * @param latestValuation - Most recent valuation point
 * @param annualReturn - Annualized return as a decimal
 * @param targetDate - Future (or equal) date to project to
 * @returns Projected value, or null when targetDate precedes latestValuation
 */
export function extrapolateValuatedValueAtDate(
  latestValuation: ValuationLike,
  annualReturn: number,
  targetDate: Date | string,
): number | null {
  const startMs = toTimeMs(latestValuation.date);
  const endMs = toTimeMs(targetDate);
  if (!Number.isFinite(startMs) || !Number.isFinite(endMs)) return null;
  const daysAhead = (endMs - startMs) / MS_PER_DAY;
  return extrapolateValuatedValue(
    latestValuation.value,
    annualReturn,
    daysAhead,
  );
}
