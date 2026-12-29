'use client';

import { Button } from '@/components/ui/button';

interface RangeSelectorProps<T extends number> {
  label: string;
  options: readonly T[];
  value: T;
  unit?: string;
  formatOption?: (value: T) => string;
  onChange: (value: T) => void;
  isDisabled?: (value: T) => boolean;
}

/**
 * Selects one observation window with the same segmented control on every chart.
 * @param props - Accessible group label, numeric options, a unit or label formatter, and state callbacks.
 * @returns Toggle buttons exposing their pressed state; unavailable windows stay disabled.
 * The parent owns the selection; this control never reads or filters data.
 */
export function RangeSelector<T extends number>({
  label,
  options,
  value,
  unit = '',
  formatOption = (option) => `${option}${unit}`,
  onChange,
  isDisabled,
}: RangeSelectorProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      className="flex shrink-0 gap-0.5 rounded-xl bg-default/70 p-1"
    >
      {options.map((option) => (
        <Button
          key={option}
          variant="ghost"
          size="xs"
          className={`min-h-9 px-3 ${value === option ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground'}`}
          aria-pressed={value === option}
          onClick={() => onChange(option)}
          disabled={isDisabled?.(option)}
        >
          {formatOption(option)}
        </Button>
      ))}
    </div>
  );
}
