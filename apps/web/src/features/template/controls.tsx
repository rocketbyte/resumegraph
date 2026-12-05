import type { FieldAlign } from '@resumegraph/core';
import { m } from '../../i18n/index.js';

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
