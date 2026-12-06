import { useState } from 'react';
import {
  DOCUMENT_FONTS,
  INK_COLORS,
  THEMES,
  THEME_KEYS,
  applyTheme,
  type DocumentStyle,
  type ThemeId,
} from '@resumegraph/core';
import { IconCheck, IconSelector } from '@tabler/icons-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { themeText } from '../../../i18n/core-text.js';
import { m } from '../../../i18n/index.js';

const THEME_IDS = Object.keys(THEMES) as ThemeId[];

/**
 * The theme the style currently matches, if any: applying it again would
 * change nothing a theme owns. A theme is a starting point that writes values,
 * so after any change the document is simply "Custom".
 */
export function matchedTheme(style: DocumentStyle): ThemeId | undefined {
  return THEME_IDS.find((id) => {
    const applied = applyTheme(style, id) as Record<string, unknown>;
    const current = style as Record<string, unknown>;
    return THEME_KEYS.every((key) => applied[key] === current[key]);
  });
}

/** A theme's look in miniature: its heading face in its accent, its two inks. */
function Preview({ id, size = 'md' }: { id: ThemeId; size?: 'sm' | 'md' }) {
  const theme = THEMES[id].style;
  const heading = 'headingFont' in theme ? theme.headingFont : theme.font;
  return (
    <span
      aria-hidden
      className={cn(
        'grid shrink-0 place-items-center rounded-[var(--radius-sm,_0.375rem)] border border-(--color-border) bg-(--color-surface) leading-none',
        size === 'md'
          ? 'size-9 text-[length:1rem]'
          : 'size-7 text-[length:0.8125rem]',
      )}
      style={{
        fontFamily: DOCUMENT_FONTS[heading].stack,
        color: INK_COLORS[theme.accent].hex,
      }}
    >
      Aa
    </span>
  );
}

/** A theme's text and accent colours. */
function Inks({ id }: { id: ThemeId }) {
  const theme = THEMES[id].style;
  return (
    <span aria-hidden className="flex shrink-0 -space-x-[3px]">
      {[theme.ink, theme.accent].map((ink, i) => (
        <span
          key={i}
          className="size-3 rounded-full border-2 border-(--color-surface)"
          style={{ background: INK_COLORS[ink].hex }}
        />
      ))}
    </span>
  );
}

/**
 * Choosing a theme from a list instead of a wall of cards: one row in the
 * panel, the whole catalog a click away, each entry previewed and described.
 */
export function ThemePicker({
  style,
  onStyleChange,
}: {
  style: DocumentStyle;
  onStyleChange: (style: DocumentStyle) => void;
}) {
  const [open, setOpen] = useState(false);
  const current = matchedTheme(style);
  const name = current ? themeText(current).name : m.rail_theme_custom();

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`${m.rail_theme()}: ${name}`}
            className="flex w-full items-center gap-(--space-3) rounded-[var(--radius-md,_0.5rem)] border border-(--color-border) bg-(--color-surface) p-[6px] pr-(--space-3) text-left cursor-pointer [transition:border-color_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out)] hover:border-(--color-border-strong) data-[popup-open]:border-(--color-accent) data-[popup-open]:shadow-[0_0_0_3px_var(--color-selected)] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] motion-reduce:[transition:none]"
          />
        }
      >
        {current ? (
          <Preview id={current} />
        ) : (
          <span
            aria-hidden
            className="grid size-9 shrink-0 place-items-center rounded-[var(--radius-sm,_0.375rem)] border border-dashed border-(--color-border-strong) text-[length:1rem] leading-none text-(--color-text-muted)"
            style={{ fontFamily: DOCUMENT_FONTS[style.font].stack }}
          >
            Aa
          </span>
        )}
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-[length:0.6875rem] font-semibold uppercase tracking-[0.08em] text-(--color-text-subtle)">
            {m.rail_theme()}
          </span>
          <span className="truncate text-[length:0.875rem] font-medium text-(--color-text)">
            {name}
          </span>
        </span>
        {current && <Inks id={current} />}
        <IconSelector
          size={15}
          aria-hidden
          className="shrink-0 text-(--color-text-subtle)"
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--anchor-width) min-w-64 gap-0 overflow-hidden p-0"
      >
        <div
          role="listbox"
          aria-label={m.rail_theme()}
          className="max-h-[22rem] overflow-y-auto overscroll-contain p-1"
        >
          {THEME_IDS.map((id) => {
            const text = themeText(id);
            const selected = id === current;
            return (
              <div
                key={id}
                role="option"
                aria-selected={selected}
                tabIndex={0}
                className="flex cursor-pointer items-center gap-(--space-3) rounded-[var(--radius-sm,_0.375rem)] px-2 py-[6px] outline-none hover:bg-(--color-surface-2) focus-visible:bg-(--color-surface-2) aria-selected:bg-(--color-selected)"
                onClick={() => {
                  onStyleChange(applyTheme(style, id));
                  setOpen(false);
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onStyleChange(applyTheme(style, id));
                    setOpen(false);
                  }
                }}
              >
                <Preview id={id} size="sm" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="truncate text-[length:0.8125rem] font-medium text-(--color-text)">
                    {text.name}
                  </span>
                  <span className="truncate text-[length:0.75rem] text-(--color-text-subtle)">
                    {text.description}
                  </span>
                </span>
                <Inks id={id} />
                {selected && (
                  <IconCheck
                    size={15}
                    aria-hidden
                    className="shrink-0 text-(--color-accent-ink)"
                  />
                )}
              </div>
            );
          })}
        </div>
      </PopoverContent>
    </Popover>
  );
}
