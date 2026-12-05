import { INK_COLORS, type FieldAlign, type InkId } from '@resumegraph/core';
import { inkName } from '../../i18n/core-text.js';
import { m } from '../../i18n/index.js';
import { cn } from '@/lib/utils';

/**
 * The control primitives the rail's sections are built from.
 *
 * Lifted out of `FormatToolbar` when the controls moved into the rail
 * (`editor-control-rail`, #47). They are shared rather than duplicated because
 * the document's ink and a line's ink are the *same control* pointed at
 * different targets — two copies would be two chances for them to drift, and
 * the whole point of the redesign is that the difference between them is
 * structural rather than accidental.
 */

export const ALIGNMENTS: { id: FieldAlign; label: () => string }[] = [
  { id: 'left', label: m.align_left },
  { id: 'center', label: m.align_center },
  { id: 'right', label: m.align_right },
];

/**
 * The alignment glyphs, drawn rather than borrowed: the shared icon set has no
 * alignment marks, and three buttons showing the same icon would be worse than
 * no icon at all. Four rules, with the short ones placed to show the alignment.
 */
export function AlignIcon({ align }: { align: FieldAlign }) {
  const short: Record<FieldAlign, { x: number; w: number }> = {
    left: { x: 1, w: 8 },
    center: { x: 3, w: 8 },
    right: { x: 5, w: 8 },
  };
  const { x, w } = short[align];
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
      {[2, 5, 8, 11].map((y, i) => {
        const isShort = i % 2 === 1;
        return (
          <rect
            key={y}
            x={isShort ? x : 1}
            y={y}
            width={isShort ? w : 12}
            height="1.4"
            rx="0.7"
            fill="currentColor"
          />
        );
      })}
    </svg>
  );
}

export interface InkSwatchesProps {
  /**
   * Names the SCOPE this row acts on — "Document colour", "Line colour".
   *
   * Load-bearing, not decoration. Two rows of the same six swatches is exactly
   * the confusion #47 exists to fix, and the group's accessible name is what
   * tells them apart for a screen reader in the same way the section heading
   * does for a sighted reader.
   */
  label: string;
  value: InkId | undefined;
  /** Whether re-picking the active ink clears it back to the document's. */
  clearable?: boolean;
  /** The accent's row, which is a choice about the page rather than a detail. */
  large?: boolean;
  onSelect: (ink: InkId) => void;
}

export function InkSwatches({
  label,
  value,
  clearable,
  large,
  onSelect,
}: InkSwatchesProps) {
  return (
    <div
      className={cn(
        'grid grid-cols-[repeat(7,_1.125rem)] gap-[6px]',
        large && 'grid-cols-[repeat(7,_1.375rem)] [&>*]:size-[1.375rem]',
      )}
      role="group"
      aria-label={label}
    >
      {Object.entries(INK_COLORS).map(([id, ink]) => (
        <button
          key={id}
          type="button"
          className="w-[1.125rem] h-[1.125rem] border border-(--color-border-strong) rounded-[50%] cursor-pointer p-0 [transition:transform_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out)] hover:not-disabled:[transform:scale(1.12)] motion-reduce:[transition:none] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[2px] disabled:cursor-not-allowed disabled:opacity-[0.4] aria-pressed:shadow-[0_0_0_2px_var(--color-surface),_0_0_0_4px_var(--color-accent)]"
          style={{ background: ink.hex }}
          title={
            clearable && value === id
              ? m.ink_click_clear({ name: inkName(id as InkId) })
              : inkName(id as InkId)
          }
          aria-label={inkName(id as InkId)}
          aria-pressed={value === id}
          onClick={() => onSelect(id as InkId)}
        />
      ))}
    </div>
  );
}
