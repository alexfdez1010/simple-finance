import { ChartLineUp } from '@phosphor-icons/react/dist/ssr';

/**
 * Identifies the product on standalone screens that have no workspace navigation.
 * @returns The shared mark and name; safe in Server Components and offline pages.
 */
export function BrandMark() {
  return (
    <p className="flex items-center gap-3 text-[15px] font-semibold tracking-tight">
      <span
        aria-hidden
        className="flex size-9 items-center justify-center rounded-xl bg-foreground text-white"
      >
        <ChartLineUp size={20} weight="bold" />
      </span>
      Simple Finance
    </p>
  );
}
