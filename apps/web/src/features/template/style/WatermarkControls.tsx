import { useState } from 'react';
import {
  INK_COLORS,
  WATERMARK_OPACITY_MAX,
  WATERMARK_OPACITY_MIN,
  WATERMARK_POSITIONS,
  WATERMARK_TEXT_MAX,
  WatermarkSchema,
  type InkId,
  type Watermark,
  type WatermarkPosition,
} from '@resumegraph/core';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { m } from '../../../i18n/index.js';
import { ColorSelect } from './ColorSelect.js';

const POSITION_LABEL: Record<WatermarkPosition, () => string> = {
  diagonal: () => m.wm_position_diagonal(),
  center: () => m.wm_position_center(),
  tiled: () => m.wm_position_tiled(),
  top: () => m.wm_position_top(),
  bottom: () => m.wm_position_bottom(),
};

/** The document's own palette, by hex: a mark is set in the inks text is. */
const INK_BY_HEX = new Map(
  (Object.keys(INK_COLORS) as InkId[]).map((id) => [
    INK_COLORS[id].hex.toLowerCase(),
    id,
  ]),
);

const SELECT =
  'h-9 w-full rounded-[var(--radius-sm,_0.375rem)] border border-(--color-border) bg-(--color-surface) px-(--space-2) text-[length:0.8125rem] text-(--color-text) cursor-pointer focus-visible:outline-2 focus-visible:outline-(--color-focus-ring)';

/**
 * The candidate's own watermark (#169): on or off, its text, where it sits,
 * its colour and how faint it is.
 *
 * Every value is held to `WatermarkSchema` before it is reported, so the
 * document only ever draws — and the presentation only ever stores — a mark
 * the server and the PDF accept. While the text is empty the last valid mark
 * is kept rather than a blank one being saved.
 */
export function WatermarkControls({
  watermark,
  onChange,
}: {
  watermark: Watermark | undefined;
  onChange: (watermark: Watermark | null) => void;
}) {
  const [draft, setDraft] = useState<Watermark>(
    () =>
      watermark ??
      WatermarkSchema.parse({
        text: m.wm_default_text(),
        color: INK_COLORS.grey.hex,
      }),
  );
  const on = watermark !== undefined;

  const update = (patch: Partial<Watermark>) => {
    const next = { ...draft, ...patch };
    setDraft(next);
    const parsed = WatermarkSchema.safeParse(next);
    if (on && parsed.success) onChange(parsed.data);
  };

  return (
    <div className="flex flex-col gap-(--space-2)">
      <label className="flex items-center justify-between gap-(--space-2) text-[length:0.8125rem] text-(--color-text)">
        {m.wm_show()}
        <Switch
          checked={on}
          onCheckedChange={(checked) => {
            if (!checked) return onChange(null);
            const parsed = WatermarkSchema.safeParse(draft);
            onChange(
              parsed.success
                ? parsed.data
                : WatermarkSchema.parse({
                    ...draft,
                    text: m.wm_default_text(),
                  }),
            );
          }}
        />
      </label>

      {on && (
        <>
          <p className="text-[length:0.8125rem] text-(--color-text-muted)">
            {m.wm_where()}
          </p>
          <Input
            aria-label={m.wm_text()}
            value={draft.text}
            maxLength={WATERMARK_TEXT_MAX}
            onChange={(e) => update({ text: e.target.value })}
          />
          <select
            className={SELECT}
            aria-label={m.wm_position()}
            value={draft.position}
            onChange={(e) =>
              update({ position: e.target.value as WatermarkPosition })
            }
          >
            {WATERMARK_POSITIONS.map((position) => (
              <option key={position} value={position}>
                {POSITION_LABEL[position]()}
              </option>
            ))}
          </select>
          <ColorSelect
            label={m.wm_colour()}
            value={INK_BY_HEX.get(draft.color.toLowerCase())}
            compact
            onChange={(ink) => ink && update({ color: INK_COLORS[ink].hex })}
          />
          <label className="flex items-center gap-(--space-2) text-[length:0.8125rem] text-(--color-text)">
            <span className="flex-1">{m.wm_opacity()}</span>
            <input
              type="range"
              className="w-28 accent-(--color-accent)"
              min={WATERMARK_OPACITY_MIN}
              max={WATERMARK_OPACITY_MAX}
              step={0.01}
              value={draft.opacity}
              onChange={(e) => update({ opacity: Number(e.target.value) })}
            />
            <span className="min-w-[2.5rem] text-right [font-variant-numeric:tabular-nums] text-(--color-text-muted)">
              {Math.round(draft.opacity * 100)}%
            </span>
          </label>
        </>
      )}
    </div>
  );
}
