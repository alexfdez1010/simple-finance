/**
 * Formats a `YYYY-MM` period for chart axes and tables.
 * @param period - Calendar month produced by the analytics services.
 * @returns A short label such as "Apr 26"; unrecognized text is returned unchanged.
 */
export function formatMonth(period: string): string {
  const match = /^(\d{4})-(\d{2})$/.exec(period);
  if (!match) return period;
  return new Date(
    Date.UTC(Number(match[1]), Number(match[2]) - 1, 1),
  ).toLocaleDateString('en-US', {
    month: 'short',
    year: '2-digit',
    timeZone: 'UTC',
  });
}

/**
 * Formats a snapshot date key without shifting its UTC calendar day.
 * @param date - ISO `YYYY-MM-DD` key.
 * @returns A label such as "Dec 28, 2026"; invalid dates are returned unchanged.
 */
export function formatSnapshotDate(date: string): string {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}
