import { useEffect, useRef, useState } from 'react';
import {
  TEMPLATES,
  resolveTemplates,
  type OfferedTemplate,
  type TemplateId,
} from '@cvgs/core';
import { Icon } from '../../ui/index.js';
import { createTemplateClient, type TemplateClient } from '../../api.js';
import { TEMPLATE_THUMBS } from './thumbnails.js';
import { templateAtsLine, templateDescription } from '../../i18n/core-text.js';
import { m } from '../../i18n/index.js';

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
 * guarantees — and a `<summary>` can only be one string. Escape and click-away
 * close it, and focus returns to the badge.
 */
function GuaranteeBadge({ template }: { template: OfferedTemplate }) {
  const [open, setOpen] = useState(false);
  const badge = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      setOpen(false);
      // Back to the control that opened it — otherwise focus is left on a node
      // that no longer exists and the next Tab starts from the top of the page.
      badge.current?.focus();
    };
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (panel.current?.contains(target) || badge.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('mousedown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('mousedown', onDown);
    };
  }, [open]);

  return (
    <span className="tcard__ats">
      <button
        ref={badge}
        type="button"
        className="tcard__cols"
        aria-expanded={open}
        aria-label={m.tpl_screener_label({
          name: template.name,
          columns: columnLabel(template),
        })}
        onClick={() => setOpen((v) => !v)}
      >
        {columnLabel(template)}
      </button>

      {open && (
        <div
          ref={panel}
          className="tcard__pop"
          role="dialog"
          aria-label={m.tpl_screener_dialog({ name: template.name })}
        >
          <p className="tcard__pop-title">{m.tpl_screener()}</p>
          <ul className="rail__ats">
            {template.ats.map((property) => (
              <li key={property}>
                <Icon name="check" size={14} />
                <span>{templateAtsLine(property)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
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

  const current = offered.find((t) => t.id === selected) ?? offered[0];

  return (
    <section className="rail__section" aria-label={m.tpl_section()}>
      <header className="rail__head">
        <h2 className="rail__title">{m.tpl_select()}</h2>
        <p className="rail__lede">{m.tpl_select_lede()}</p>
      </header>

      <ul className="rail__grid">
        {offered.map((template) => {
          const Thumb = TEMPLATE_THUMBS[template.id];
          return (
            <li key={template.id} className="rail__cell">
              <button
                type="button"
                className="tcard"
                aria-pressed={template.id === selected}
                onClick={() => onSelect(template.id)}
              >
                {/* The template's own shape, drawn by the template. Presentation
                    only — the card is named by the template's name. */}
                <span className="tcard__preview">
                  <Thumb />
                </span>

                <span className="tcard__name">{template.name}</span>

                {/* The OPERATOR's badge — "Popular", "New" — which is a business
                    decision that changes without a deploy. Deliberately drawn
                    differently from the structural one below. */}
                {template.badge && (
                  <span className="tcard__badge">{template.badge}</span>
                )}

                {template.id === selected && (
                  <span className="tcard__check" aria-hidden="true">
                    <Icon name="check" size={11} />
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
        <div className="tinfo">
          <p className="tinfo__head">
            {/* "Harvard Style", not "Harvard": the cards above already carry
                the bare names, and a heading repeating one exactly reads as a
                caption for whichever card sits nearest it. */}
            <span className="tinfo__name">
              {m.tpl_style_name({ name: current.name })}
            </span>
            {/* Stated once, here, rather than on every card: every template in
                the catalog is US Letter, so a card repeating it spends a line
                of text distinguishing nothing. */}
            <span className="rail__meta">{pageName(current.page)}</span>
          </p>
          <p className="rail__desc">
            {templateDescription(current.id, current.description)}
          </p>
        </div>
      )}
    </section>
  );
}
