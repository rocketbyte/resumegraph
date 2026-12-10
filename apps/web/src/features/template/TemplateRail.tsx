import { useEffect, useState } from 'react';
import {
  TEMPLATES,
  resolveTemplates,
  type OfferedTemplate,
  type TemplateId,
} from '@resumegraph/core';
import { createTemplateClient, type TemplateClient } from '../../api.js';
import { TEMPLATE_THUMBS } from './thumbnails.js';
import { PREVIEW_SIZE, TEMPLATE_PREVIEWS } from './previews.js';
import { templateAtsLine, templateDescription } from '../../i18n/core-text.js';
import { m } from '../../i18n/index.js';
import { IconCheck } from '@tabler/icons-react';
import { preloadTemplate } from '@resumekit/react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';

export interface TemplateRailProps {
  selected: TemplateId;
  onSelect: (id: TemplateId) => void;
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: TemplateClient;
}

/** How a page size is written for a reader, rather than for the catalog. */
function pageName(page: string): string {
  return page === 'letter' ? m.tpl_page_letter() : 'A4';
}

/**
 * The badge on a card: the one property that tells the templates apart AND that
 * a screening system reads differently.
 *
 * From the catalog's structured `columns`, never from its guarantee prose — see
 * `editor-tabbed-rail` (#48), design decision 3.
 *
 * Resolved from the **local** catalog rather than from the served list, and that
 * is a correction rather than a preference: `columns` is a renderer-bound fact
 * and the renderer is in this bundle, so the client already knows it for every
 * template it can draw. Reading the served value made the badge depend on the
 * API being no older than the web app — and when it was older the badge did not
 * degrade, it printed `undefined columns` on every card. An API one deploy
 * behind is a normal state, not an exceptional one.
 */
function columnLabel(template: OfferedTemplate): string {
  const columns = TEMPLATES[template.id]?.columns ?? template.columns;
  return m.tpl_columns({ count: columns });
}

/**
 * The templates this client can actually draw.
 *
 * The served list is authoritative about what is OFFERED, and the bundle is
 * authoritative about what can be RENDERED. When the API is ahead of the web
 * app it names a template with no miniature and no renderer here, and drawing
 * it throws — `<Thumb />` on `undefined` takes out the whole rail. Filtering is
 * what makes a version skew a missing card instead of a blank screen.
 */
function renderable(templates: OfferedTemplate[]): OfferedTemplate[] {
  return templates.filter((t) => t.id in TEMPLATE_THUMBS);
}

/**
 * The templates offered, as this client can draw them: the code catalog at
 * once, then the served list when it answers. A failed request keeps the
 * catalog — a chooser has to open either way.
 */
export function useOfferedTemplates(
  client?: TemplateClient,
): OfferedTemplate[] {
  const [offered, setOffered] = useState<OfferedTemplate[]>(() =>
    resolveTemplates(),
  );

  useEffect(() => {
    const api = client ?? createTemplateClient();
    let alive = true;
    api
      .listTemplates()
      .then((templates) => {
        // An empty response would mean an empty chooser; the catalog is a
        // better answer than nothing at all.
        const drawable = renderable(templates);
        if (alive && drawable.length > 0) setOffered(drawable);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [client]);

  return offered;
}

/**
 * The guarantees, reached from the badge.
 *
 * They used to be a `<details>` panel under the description — the rail's longest
 * block, read once per account, and the first thing #48's brief asked to
 * remove. What could NOT be removed is the guarantees themselves: they are the
 * product's central claim rather than marketing copy, so the badge that
 * identifies a template is also the control that opens them.
 *
 * A button and a panel rather than `<details>`, because the trigger has to say
 * two things at once — the template's column structure, and that it opens the
 * guarantees — and a `<summary>` can only be one string. The popover closes on
 * Escape and click-away and returns focus to the badge.
 */
function GuaranteeBadge({ template }: { template: OfferedTemplate }) {
  return (
    <span className="relative flex justify-center">
      <Popover>
        <PopoverTrigger
          className="text-[length:0.625rem] whitespace-nowrap font-semibold tracking-[0.02em] text-(--color-text-subtle) text-center cursor-pointer bg-(--color-surface-2) border-0 rounded-[999px] [transition:color_150ms_ease,_background_150ms_ease] py-[1px] px-[6px] hover:text-(--color-text) hover:bg-(--color-border) aria-expanded:text-(--color-text) aria-expanded:bg-(--color-border) focus-visible:outline-2 focus-visible:outline-(--color-accent) focus-visible:outline-offset-[1px] motion-reduce:[transition:none]"
          aria-label={m.tpl_screener_label({
            name: template.name,
            columns: columnLabel(template),
          })}
        >
          {columnLabel(template)}
        </PopoverTrigger>
        <PopoverContent
          align="start"
          aria-label={m.tpl_screener_dialog({ name: template.name })}
          className="absolute bottom-[calc(100%_+_6px)] left-0 max-w-[15rem] border border-(--color-border)"
        >
          <p className="text-[length:0.6875rem] font-semibold tracking-[0.08em] uppercase text-(--color-text-subtle) mt-0 mr-0 mb-(--space-2) ml-0">
            {m.tpl_screener()}
          </p>
          <ul className="flex flex-col gap-(--space-2) list-none p-0 m-0 [&_li]:flex [&_li]:items-start [&_li]:gap-(--space-2) [&_li]:text-[length:0.75rem] [&_li]:leading-[1.45] [&_li]:text-(--color-text-muted) [&_svg]:mt-[0.2em] [&_svg]:flex-none [&_svg]:text-(--color-success)">
            {template.ats.map((property) => (
              <li key={property}>
                <IconCheck size={14} />
                <span>{templateAtsLine(property)}</span>
              </li>
            ))}
          </ul>
        </PopoverContent>
      </Popover>
    </span>
  );
}

/**
 * The rail's **template** section: **choose**, then **read about it**, then **be
 * reassured**.
 *
 * The three blocks answer different questions, and they are ordered by when
 * those questions are asked — *which one?*, *what is this one?*, *can I trust
 * it?*
 *
 * That order is #31's and stands, and #47 did not disturb it: this became one
 * SECTION of a control column rather than the whole rail, and the three blocks
 * inside it are contiguous and in the same order they were.
 *
 * What changed before that was the **scale**: the chooser was
 * built for a catalog of one and drew a page-sized miniature per card, so a
 * second template pushed the description and the guarantees off the screen —
 * the block that says what you just picked became the one thing you had to
 * scroll to reach. The cards are now thumbnails, several to a row.
 *
 * Each card draws **its own template's** miniature. They previously shared one
 * generic drawing traced from Harvard, which meant the control whose job is
 * telling templates apart showed two identical pictures and asserted a sameness
 * that is false. The miniatures live with the templates, so adding one is not a
 * change to this file.
 *
 * The offered list comes from the API, so an operator can disable, reorder or
 * badge a template without a deploy. A failed request falls back to the code
 * catalog rather than an empty rail — the editor has to open either way.
 */
export function TemplateRail({
  selected,
  onSelect,
  client,
}: TemplateRailProps) {
  const offered = useOfferedTemplates(client);
  const current = offered.find((t) => t.id === selected) ?? offered[0];

  return (
    <section
      className="flex flex-col gap-(--space-2)"
      aria-label={m.tpl_section()}
    >
      <header className="flex flex-wrap items-center gap-(--space-2)">
        <h2 className="mt-0 mx-0 mb-(--space-2) text-(length:--text-lg) font-semibold tracking-[-0.01em] text-(--color-text)">
          {m.tpl_select()}
        </h2>
        <p className="basis-[100%] text-[length:0.6875rem] leading-[1.4] text-(--color-text-subtle) m-0">
          {m.tpl_select_lede()}
        </p>
      </header>

      <ul className="grid grid-cols-[1fr_1fr] gap-(--space-2) list-none p-0 m-0">
        {offered.map((template) => {
          const Thumb = TEMPLATE_THUMBS[template.id];
          const preview = TEMPLATE_PREVIEWS[template.id];
          return (
            <li
              key={template.id}
              className="flex flex-col gap-[4px] items-stretch"
            >
              <button
                type="button"
                className="relative flex flex-col items-stretch gap-[0.375rem] w-full text-inherit bg-(--color-surface-2) border border-transparent rounded-[var(--radius-md,_0.5rem)] cursor-pointer [transition:border-color_120ms_ease,_transform_120ms_ease,_background_120ms_ease] p-[0.375rem] hover:bg-(--color-surface) hover:border-(--color-border) hover:[transform:translateY(-1px)] focus-visible:outline-2 focus-visible:outline-(--color-focus-ring) focus-visible:outline-offset-[2px] aria-pressed:border-(--color-accent) aria-pressed:shadow-[0_0_0_1px_var(--color-accent)]"
                aria-pressed={template.id === selected}
                /* Templates load on demand: start as soon as one is likely
                   to be chosen, so the click draws it without a wait. */
                onPointerEnter={() => void preloadTemplate(template.id)}
                onFocus={() => void preloadTemplate(template.id)}
                onClick={() => onSelect(template.id)}
              >
                {/* The template itself: its first page, rendered with a sample
                    resume and photographed (`previews.ts`), at the page's own
                    shape. The drawn miniature stands in only where no picture
                    exists. Presentation only — the card is named by its name. */}
                <span className="block aspect-[8.5/11] overflow-hidden rounded-[4px] bg-white shadow-[0_0_0_1px_var(--color-border),_0_2px_6px_-3px_oklch(0.3_0.02_260_/_0.35)]">
                  {preview ? (
                    <img
                      src={preview}
                      alt=""
                      width={PREVIEW_SIZE.width}
                      height={PREVIEW_SIZE.height}
                      loading="lazy"
                      decoding="async"
                      className="block h-full w-full object-cover object-top"
                    />
                  ) : (
                    <Thumb />
                  )}
                </span>

                <span className="text-[length:0.6875rem] font-semibold leading-[1.2] text-(--color-text) text-center">
                  {template.name}
                </span>

                {/* The OPERATOR's badge — "Popular", "New" — which is a business
                    decision that changes without a deploy. Deliberately drawn
                    differently from the structural one below. */}
                {template.badge && (
                  <span className="absolute top-[0.25rem] left-[0.25rem] text-[length:0.5625rem] font-semibold text-(--color-on-accent) bg-(--color-accent) rounded-[999px] py-0 px-[5px]">
                    {template.badge}
                  </span>
                )}

                {template.id === selected && (
                  <span
                    className="absolute top-[0.25rem] right-[0.25rem] grid place-items-center w-[0.875rem] h-[0.875rem] text-(--color-on-accent) bg-(--color-accent) rounded-[50%]"
                    aria-hidden="true"
                  >
                    <IconCheck size={11} />
                  </span>
                )}
              </button>

              {/*
               * A sibling of the card, never a child of it: the card is a
               * button, and a button inside a button is markup no browser
               * agrees on. This is what makes the guarantees keyboard-reachable
               * now that the disclosure panel is gone.
               */}
              <GuaranteeBadge template={template} />
            </li>
          );
        })}
      </ul>

      {/*
       * What the SELECTED template is, in its own panel below the grid.
       *
       * A card of its own rather than a loose paragraph: with four thumbnails
       * above it, a run of unframed text reads as a caption for the last card
       * rather than as a description of the chosen one.
       */}
      {current && (
        <div className="bg-(--color-surface-2) border border-(--color-border) rounded-[var(--radius-md,_0.5rem)] p-(--space-3)">
          <p className="flex gap-(--space-2) items-center justify-between mt-0 mr-0 mb-(--space-2) ml-0">
            {/* "Harvard Style", not "Harvard": the cards above already carry
                the bare names, and a heading repeating one exactly reads as a
                caption for whichever card sits nearest it. */}
            <span className="text-[length:0.8125rem] font-semibold text-(--color-text)">
              {m.tpl_style_name({ name: current.name })}
            </span>
            {/* Stated once, here, rather than on every card: every template in
                the catalog is US Letter, so a card repeating it spends a line
                of text distinguishing nothing. */}
            <span className="inline-block text-[length:0.625rem] font-semibold tracking-[0.04em] text-(--color-text-subtle) whitespace-nowrap border border-(--color-border) rounded-[999px] py-0 px-[0.375rem]">
              {pageName(current.page)}
            </span>
          </p>
          <p className="text-[length:0.75rem] leading-[1.5] text-(--color-text-muted) m-0">
            {templateDescription(current.id, current.description)}
          </p>
        </div>
      )}
    </section>
  );
}
