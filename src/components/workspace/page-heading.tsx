import type { ReactNode } from 'react';

/**
 * Renders a workspace title, explanation, and optional actions.
 * @param props - Plain-language title, optional description, and independent controls.
 * @returns A responsive header; long text wraps without hiding actions.
 * Pure presentation with no data fetching or state.
 */
export function PageHeading({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-4">
      <div className="min-w-0">
        <h1 className="text-[26px] leading-tight font-semibold tracking-[-0.035em] sm:text-[32px]">
          {title}
        </h1>
        {description && (
          <p className="mt-2 max-w-prose text-[13px] leading-relaxed text-muted-foreground sm:text-sm">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}
