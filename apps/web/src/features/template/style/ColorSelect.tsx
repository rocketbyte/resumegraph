import { useState } from 'react';
import { INK_COLORS, type InkId } from '@resumegraph/core';
import { IconCheck, IconChevronDown, IconRotate } from '@tabler/icons-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { inkName } from '../../../i18n/core-text.js';

const INK_IDS = Object.keys(INK_COLORS) as InkId[];

/**
 * A colour from the document palette: a trigger showing the current colour and
 * its name, opening the whole palette.
 *
 * With `defaultLabel` the colour can also be given back — to the template, or
 * to the document for a single line — which reports `undefined`. `compact`
 * draws the trigger as the swatch alone, for a toolbar.
 */
export function ColorSelect({
  label,
  value,
  defaultLabel,
  compact,
  onChange,
}: {
  label: string;
  value: InkId | undefined;
  defaultLabel?: string;
  compact?: boolean;
  onChange: (ink: InkId | undefined) => void;
}) {
  const [open, setOpen] = useState(false);
  const name = value ? inkName(value) : (defaultLabel ?? '');
  const choose = (ink: InkId | undefined) => {
    onChange(ink);
    setOpen(false);
  };

  const swatch = (ink: InkId | undefined, size: string) => (
    <span
      aria-hidden
      className={cn(
        'shrink-0 rounded-full border border-(--color-border-strong)',
        size,
        !ink &&
          'bg-[conic-gradient(var(--color-surface-3)_25%,var(--color-surface)_0_50%,var(--color-surface-3)_0_75%,var(--color-surface)_0)] [background-size:8px_8px]',
      )}
      style={ink ? { background: INK_COLORS[ink].hex } : undefined}
    />
  );

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`${label}: ${name}`}
            title={compact ? `${label}: ${name}` : undefined}
            className={cn(
              'flex items-center gap-2 rounded-[var(--radius-sm,_0.375rem)] border border-(--color-border) bg-(--color-surface) cursor-pointer [transition:border-color_var(--dur-fast)_var(--ease-out)] hover:border-(--color-border-strong) data-[popup-open]:border-(--color-accent) focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] motion-reduce:[transition:none]',
              compact ? 'h-[1.875rem] px-[6px]' : 'h-9 w-full px-(--space-3)',
            )}
          />
        }
      >
        {swatch(value, compact ? 'size-4' : 'size-[1.125rem]')}
        {!compact && (
          <span className="min-w-0 flex-1 truncate text-left text-[length:0.8125rem] text-(--color-text)">
            {name}
          </span>
        )}
        <IconChevronDown
          size={compact ? 12 : 14}
          aria-hidden
          className="shrink-0 text-(--color-text-subtle)"
        />
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto gap-3 p-3">
        <div
          role="group"
          aria-label={label}
          className="grid grid-cols-[repeat(7,_1.5rem)] gap-[6px]"
        >
          {INK_IDS.map((ink) => (
            <button
              key={ink}
              type="button"
              aria-label={inkName(ink)}
              title={inkName(ink)}
              aria-pressed={value === ink}
              className="grid size-6 place-items-center rounded-full border border-(--color-border-strong) cursor-pointer text-white [transition:transform_var(--dur-fast)_var(--ease-out)] hover:scale-110 focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[2px] aria-pressed:shadow-[0_0_0_2px_var(--color-surface),_0_0_0_4px_var(--color-accent)] motion-reduce:[transition:none]"
              style={{ background: INK_COLORS[ink].hex }}
              onClick={() => choose(ink)}
            >
              {value === ink && <IconCheck size={13} aria-hidden />}
            </button>
          ))}
        </div>
        {defaultLabel && (
          <button
            type="button"
            aria-pressed={value === undefined}
            className="flex items-center gap-2 rounded-[var(--radius-sm,_0.375rem)] px-1 py-1 text-[length:0.8125rem] text-(--color-text-muted) cursor-pointer hover:bg-(--color-surface-2) hover:text-(--color-text) aria-pressed:text-(--color-accent-ink)"
            onClick={() => choose(undefined)}
          >
            <IconRotate size={14} aria-hidden />
            {defaultLabel}
          </button>
        )}
      </PopoverContent>
    </Popover>
  );
}
