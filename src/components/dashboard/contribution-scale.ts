/** Horizontal geometry of one diverging bar, in percentages of its track. */
export interface ContributionBar {
  start: number;
  width: number;
}

/**
 * Maps signed values onto one shared 0–100 track that always contains zero.
 * @param values - Monetary results; empty or all-zero input yields empty bars.
 * @returns The zero position and a mapper from a value to its bar geometry.
 * One-sided data uses the whole track instead of reserving an empty half.
 */
export function contributionScale(values: readonly number[]) {
  const minimum = Math.min(0, ...values);
  const maximum = Math.max(0, ...values);
  const span = maximum - minimum || 1;
  const zero = (Math.abs(minimum) / span) * 100;
  return {
    zero,
    /** Converts one value; losses extend left from zero and gains extend right. */
    bar(value: number): ContributionBar {
      const width = (Math.abs(value) / span) * 100;
      return { start: value < 0 ? zero - width : zero, width };
    },
  };
}
