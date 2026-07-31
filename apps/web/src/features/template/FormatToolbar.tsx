import type { ReactNode } from 'react';
import {
  DOCUMENT_FONTS,
  INK_COLORS,
  SCALE_MAX,
  SCALE_MIN,
  SCALE_STEP,
  normalizeScale,
  type DocumentFontId,
  type DocumentStyle,
  type FieldAlign,
  type FieldFormat,
  type InkId,
} from '@cvgs/core';
import './toolbar.css';

export interface FormatToolbarProps {
  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;
  /** The formatting of the selected field, or null when nothing is selected. */
  selected: FieldFormat | null;
  onFieldChange: (patch: Partial<Omit<FieldFormat, 'path'>>) => void;
  /**
   * Save and export, rendered at the END of this bar.
   *
   * They live here rather than in a band of their own because that is where a
   * document editor puts them, and because a lone save bar above the toolbar was
   * one of the four rows of chrome that pushed the document off the screen.
   */
  actions?: ReactNode;
}

const ALIGNMENTS: { id: FieldAlign; label: string }[] = [
  { id: 'left', label: 'Align left' },
  { id: 'center', label: 'Centre' },
  { id: 'right', label: 'Align right' },
];

/**
 * The alignment glyphs, drawn rather than borrowed: the shared icon set has no
 * alignment marks, and three buttons showing the same icon would be worse than
 * no icon at all. Four rules, with the short ones placed to show the alignment.
 */
function AlignIcon({ align }: { align: FieldAlign }) {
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

/**
 * The formatting toolbar.
 *
 * Two groups, kept visibly distinct because they answer different questions:
 * what the **document** is set in, and how the **selected line** differs from
 * that. The field group is inert with nothing selected rather than silently
 * doing nothing to an invisible target.
 *
 * Every control is populated from the catalogs in `@cvgs/core`, so there is no
 * font, ink or size here that the domain has not vetted — a candidate cannot
 * express a document the product would have to disown.
 */
export function FormatToolbar({
  style,
  onStyleChange,
  selected,
  onFieldChange,
  actions,
}: FormatToolbarProps) {
  const disabled = selected === null;
  const scalePct = Math.round(style.scale * 100);

  const setScale = (next: number) =>
    onStyleChange({ ...style, scale: normalizeScale(next) });

  return (
    <div className="fmt" role="toolbar" aria-label="Formatting">
      {/* ── Document ─────────────────────────────────────────────────────── */}
      <div className="fmt__group" role="group" aria-label="Document">
        <span className="fmt__label">Document</span>

        <label className="fmt__field">
          <span className="sr-only">Typeface</span>
          <select
            className="fmt__select"
            value={style.font}
            onChange={(e) =>
              onStyleChange({
                ...style,
                font: e.target.value as DocumentFontId,
              })
            }
          >
            {Object.entries(DOCUMENT_FONTS).map(([id, font]) => (
              <option key={id} value={id} style={{ fontFamily: font.stack }}>
                {font.name}
              </option>
            ))}
          </select>
        </label>

        <div className="fmt__stepper" role="group" aria-label="Text size">
          <button
            type="button"
            className="fmt__btn"
            aria-label="Smaller text"
            disabled={style.scale <= SCALE_MIN}
            onClick={() => setScale(style.scale - SCALE_STEP)}
          >
            −
          </button>
          {/* Reads as a percentage because that is what it is: a multiplier on
              the template's own scale, not a point size. */}
          <span className="fmt__scale" aria-live="polite">
            {scalePct}%
          </span>
          <button
            type="button"
            className="fmt__btn"
            aria-label="Larger text"
            disabled={style.scale >= SCALE_MAX}
            onClick={() => setScale(style.scale + SCALE_STEP)}
          >
            +
          </button>
        </div>

        <InkSwatches
          label="Document colour"
          value={style.ink}
          onSelect={(ink) => onStyleChange({ ...style, ink })}
        />
      </div>

      <span className="fmt__divider" aria-hidden="true" />

      {/* ── Selected line ────────────────────────────────────────────────── */}
      <div className="fmt__group" role="group" aria-label="Selected line">
        <span className="fmt__label">
          {disabled ? 'Select a line' : 'Selected line'}
        </span>

        <button
          type="button"
          className="fmt__btn fmt__btn--bold"
          aria-label="Bold"
          aria-pressed={selected?.bold === true}
          disabled={disabled}
          onClick={() => onFieldChange({ bold: !selected?.bold })}
        >
          B
        </button>

        <div className="fmt__segmented" role="group" aria-label="Alignment">
          {ALIGNMENTS.map((a) => (
            <button
              key={a.id}
              type="button"
              className={`fmt__btn fmt__align fmt__align--${a.id}`}
              aria-label={a.label}
              aria-pressed={selected?.align === a.id}
              disabled={disabled}
              onClick={() =>
                onFieldChange({
                  // Pressing the active alignment clears it, returning the line
                  // to whatever the template says — which is not the same as
                  // left, and is not otherwise reachable.
                  align: selected?.align === a.id ? undefined : a.id,
                })
              }
            >
              <AlignIcon align={a.id} />
            </button>
          ))}
        </div>

        <InkSwatches
          label="Line colour"
          value={selected?.ink}
          disabled={disabled}
          clearable
          onSelect={(ink) =>
            onFieldChange({ ink: selected?.ink === ink ? undefined : ink })
          }
        />
      </div>

      {actions && <div className="fmt__actions">{actions}</div>}
    </div>
  );
}

interface InkSwatchesProps {
  label: string;
  value: InkId | undefined;
  disabled?: boolean;
  /** Whether re-picking the active ink clears it back to the document's. */
  clearable?: boolean;
  onSelect: (ink: InkId) => void;
}

function InkSwatches({
  label,
  value,
  disabled,
  clearable,
  onSelect,
}: InkSwatchesProps) {
  return (
    <div className="fmt__inks" role="group" aria-label={label}>
      {Object.entries(INK_COLORS).map(([id, ink]) => (
        <button
          key={id}
          type="button"
          className="fmt__ink"
          style={{ background: ink.hex }}
          title={
            clearable && value === id
              ? `${ink.name} — click to clear`
              : ink.name
          }
          aria-label={ink.name}
          aria-pressed={value === id}
          disabled={disabled}
          onClick={() => onSelect(id as InkId)}
        />
      ))}
    </div>
  );
}
