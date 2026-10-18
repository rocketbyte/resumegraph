import { cn } from '@/lib/utils';

export interface SegmentOption<T extends string> {
  value: T;
  label: string;
}

export interface SegmentedControlProps<T extends string> {
  options: readonly SegmentOption<T>[];
  value: T;
  onChange(value: T): void;
  'aria-label': string;
  className?: string;
}

/**
 * Mutually exclusive filter pills (the dashboard's All / Auto-tailored / Cover
 * letters switch). A radio group rather than buttons, so arrow keys move the
 * selection the way assistive tech users expect of a single-choice control.
 */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
  'aria-label': ariaLabel,
  className,
}: SegmentedControlProps<T>) {
  return (
    <div
      className={cn('ui-segmented', className)}
      role="radiogroup"
      aria-label={ariaLabel}
    >
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={opt.value === value}
          tabIndex={opt.value === value ? 0 : -1}
          className="ui-segmented__opt"
          onClick={() => onChange(opt.value)}
          onKeyDown={(e) => {
            if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
            e.preventDefault();
            const i = options.findIndex((o) => o.value === value);
            const next =
              e.key === 'ArrowRight'
                ? (i + 1) % options.length
                : (i - 1 + options.length) % options.length;
            onChange(options[next].value);
          }}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
