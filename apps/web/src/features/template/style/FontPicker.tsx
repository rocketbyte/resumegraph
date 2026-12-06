import { useId, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import {
  DOCUMENT_FONTS,
  FONT_CATEGORIES,
  type DocumentFontId,
  type FontCategory,
} from '@resumegraph/core';
import { IconCheck, IconSearch, IconSelector } from '@tabler/icons-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { m } from '../../../i18n/index.js';

const CATEGORY_NAMES: Record<FontCategory, () => string> = {
  sans: m.font_cat_sans,
  serif: m.font_cat_serif,
  slab: m.font_cat_slab,
};

const FONT_IDS = Object.keys(DOCUMENT_FONTS) as DocumentFontId[];

/** Case and accent blind, so "garamond" finds "Garamond". */
const fold = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/**
 * Choosing a typeface from the whole catalog: a searchable list, grouped by
 * kind, every entry drawn in itself.
 *
 * Only catalog fonts can be chosen, so the list is long but never free: every
 * face in it ships with the library and draws the same on screen and in the
 * PDF. With `sameLabel`, the first option is "none of its own" (a heading
 * set in the body's font), which reports `undefined`.
 */
export function FontPicker({
  label,
  value,
  sameLabel,
  onChange,
}: {
  label: string;
  value: DocumentFontId | undefined;
  sameLabel?: string;
  onChange: (font: DocumentFontId | undefined) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const list = useRef<HTMLDivElement>(null);

  const groups = useMemo(() => {
    const q = fold(query.trim());
    return FONT_CATEGORIES.map((category) => ({
      category,
      fonts: FONT_IDS.filter(
        (id) =>
          DOCUMENT_FONTS[id].category === category &&
          (!q || fold(DOCUMENT_FONTS[id].name).includes(q)),
      ).sort((a, b) =>
        DOCUMENT_FONTS[a].name.localeCompare(DOCUMENT_FONTS[b].name),
      ),
    })).filter((g) => g.fonts.length > 0);
  }, [query]);

  /* One flat order for the keyboard: the "same" option, then every group. */
  const showSame = Boolean(sameLabel) && !query.trim();
  const flat: (DocumentFontId | undefined)[] = [
    ...(showSame ? [undefined] : []),
    ...groups.flatMap((g) => g.fonts),
  ];

  const choose = (font: DocumentFontId | undefined) => {
    onChange(font);
    setOpen(false);
  };

  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next =
        (active + (e.key === 'ArrowDown' ? 1 : -1) + flat.length) %
        Math.max(flat.length, 1);
      setActive(next);
      list.current
        ?.querySelector(`[data-index="${next}"]`)
        ?.scrollIntoView({ block: 'nearest' });
    } else if (e.key === 'Enter' && flat.length > 0) {
      e.preventDefault();
      choose(flat[active]);
    }
  };

  const current = value ? DOCUMENT_FONTS[value] : undefined;
  const optionId = (i: number) => `${listId}-${i}`;

  const option = (font: DocumentFontId | undefined, index: number) => {
    const selected = font === value;
    return (
      <div
        key={font ?? 'same'}
        id={optionId(index)}
        data-index={index}
        role="option"
        aria-selected={selected}
        className={cn(
          'flex cursor-pointer items-center justify-between gap-2 rounded-[var(--radius-sm,_0.375rem)] px-2 py-[6px] text-[length:0.9375rem] text-(--color-text)',
          index === active && 'bg-(--color-surface-2)',
          selected && 'text-(--color-accent-ink)',
        )}
        style={font ? { fontFamily: DOCUMENT_FONTS[font].stack } : undefined}
        onMouseEnter={() => setActive(index)}
        onClick={() => choose(font)}
      >
        <span className="truncate">
          {font ? DOCUMENT_FONTS[font].name : sameLabel}
        </span>
        {selected && <IconCheck size={15} aria-hidden className="shrink-0" />}
      </div>
    );
  };

  let index = showSame ? 1 : 0;

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setQuery('');
          const at = flat.indexOf(value);
          setActive(at < 0 ? 0 : at);
        }
      }}
    >
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`${label}: ${current?.name ?? sameLabel ?? ''}`}
            className="flex h-9 w-full items-center gap-2 rounded-[var(--radius-sm,_0.375rem)] border border-(--color-border) bg-(--color-surface) px-(--space-3) text-left cursor-pointer [transition:border-color_var(--dur-fast)_var(--ease-out),_box-shadow_var(--dur-fast)_var(--ease-out)] hover:border-(--color-border-strong) data-[popup-open]:border-(--color-accent) data-[popup-open]:shadow-[0_0_0_3px_var(--color-selected)] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[1px] motion-reduce:[transition:none]"
          />
        }
      >
        <span
          className="min-w-0 flex-1 truncate text-[length:0.875rem] text-(--color-text)"
          style={current ? { fontFamily: current.stack } : undefined}
        >
          {current?.name ?? sameLabel}
        </span>
        {current && (
          <span className="shrink-0 text-[length:0.6875rem] text-(--color-text-subtle)">
            {CATEGORY_NAMES[current.category]()}
          </span>
        )}
        <IconSelector
          size={14}
          aria-hidden
          className="shrink-0 text-(--color-text-subtle)"
        />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="w-(--anchor-width) min-w-60 gap-0 overflow-hidden p-0"
      >
        <label className="flex items-center gap-2 border-b border-(--color-border) px-3 py-2">
          <IconSearch
            size={15}
            aria-hidden
            className="shrink-0 text-(--color-text-subtle)"
          />
          <input
            autoFocus
            type="search"
            role="combobox"
            aria-expanded
            aria-controls={listId}
            aria-activedescendant={
              flat.length > 0 ? optionId(active) : undefined
            }
            aria-label={m.rail_font_search()}
            placeholder={m.rail_font_search()}
            className="min-w-0 flex-1 bg-transparent text-[length:0.875rem] text-(--color-text) outline-none placeholder:text-(--color-text-subtle)"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKey}
          />
        </label>
        <div
          ref={list}
          id={listId}
          role="listbox"
          aria-label={label}
          className="max-h-72 overflow-y-auto overscroll-contain p-1"
        >
          {showSame && option(undefined, 0)}
          {groups.map((g) => (
            <div
              key={g.category}
              role="group"
              aria-label={CATEGORY_NAMES[g.category]()}
            >
              <div
                aria-hidden
                className="px-2 pt-2 pb-1 text-[length:0.6875rem] font-medium uppercase tracking-[0.06em] text-(--color-text-subtle)"
              >
                {CATEGORY_NAMES[g.category]()}
              </div>
              {g.fonts.map((font) => option(font, index++))}
            </div>
          ))}
          {flat.length === 0 && (
            <p className="m-0 px-2 py-6 text-center text-[length:0.8125rem] text-(--color-text-subtle)">
              {m.rail_font_none()}
            </p>
          )}
        </div>
      </PopoverContent>
    </Popover>
  );
}
