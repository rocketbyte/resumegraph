import { useEffect, useState } from 'react';
import {
  resolveTemplates,
  type OfferedTemplate,
  type TemplateId,
} from '@cvgs/core';
import { Icon } from '../../ui/index.js';
import { createTemplateClient, type TemplateClient } from '../../api.js';
import { TEMPLATE_THUMBS } from './thumbnails.js';

export interface TemplateRailProps {
  selected: TemplateId;
  onSelect: (id: TemplateId) => void;
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: TemplateClient;
}

/** How a page size is written for a reader, rather than for the catalog. */
function pageName(page: string): string {
  return page === 'letter' ? 'US Letter' : 'A4';
}

/**
 * The template rail: **choose**, then **read about it**, then **be reassured**.
 *
 * The three blocks answer different questions, and they are ordered by when
 * those questions are asked — *which one?*, *what is this one?*, *can I trust
 * it?*
 *
 * That order is #31's and stands. What changed is the **scale**: the chooser was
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
        if (alive && templates.length > 0) setOffered(templates);
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [client]);

  const current = offered.find((t) => t.id === selected) ?? offered[0];

  return (
    <nav className="rail" aria-label="Resume templates">
      <h2 className="rail__title">Template</h2>

      <ul className="rail__grid">
        {offered.map((template) => {
          const Thumb = TEMPLATE_THUMBS[template.id];
          return (
            <li key={template.id}>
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

                {template.badge && (
                  <span className="tcard__badge">{template.badge}</span>
                )}

                {template.id === selected && (
                  <span className="tcard__check" aria-hidden="true">
                    <Icon name="check" size={11} />
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>

      {current && (
        <p className="rail__desc">
          {current.description}{' '}
          {/* Stated once, here, rather than on every card: every template in
              the catalog is US Letter, so a card repeating it spends a line of
              text distinguishing nothing. */}
          <span className="rail__meta">{pageName(current.page)}</span>
        </p>
      )}

      {/*
       * Reassurance, last — and closed.
       *
       * By the rail's own reasoning these are read once and then never again,
       * and they are its longest block. A native disclosure rather than a
       * `useState` and a div: keyboard operable, announced as a disclosure, and
       * opened by find-in-page, none of which the hand-rolled version gets for
       * free.
       */}
      {current && (
        <details className="rail__ats-panel">
          <summary className="rail__subtitle">ATS-safe by construction</summary>
          <ul className="rail__ats">
            {current.ats.map((property) => (
              <li key={property}>
                <Icon name="check" size={14} />
                <span>{property}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
    </nav>
  );
}
