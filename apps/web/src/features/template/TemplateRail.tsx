import { useEffect, useState } from 'react';
import {
  resolveTemplates,
  type OfferedTemplate,
  type TemplateId,
} from '@cvgs/core';
import { Icon } from '../../ui/index.js';
import { createTemplateClient, type TemplateClient } from '../../api.js';

export interface TemplateRailProps {
  selected: TemplateId;
  onSelect: (id: TemplateId) => void;
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: TemplateClient;
}

/**
 * The template rail: **choose**, then **read about it**, then **be reassured**.
 *
 * The three blocks answer different questions, and they are ordered by when
 * those questions are asked — *which one?*, *what is this one?*, *can I trust
 * it?* The ATS guarantees come last because they are read once and then never
 * again, while the chooser is the reason the rail exists. They used to sit in
 * the same visual weight as the selector, which made the thing you pick and the
 * thing you read about it indistinguishable.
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
        {offered.map((template) => (
          <li key={template.id}>
            <button
              type="button"
              className="tcard"
              aria-pressed={template.id === selected}
              onClick={() => onSelect(template.id)}
            >
              {/* A miniature of the template's shape — a centred name block, a
                  rule, and lines — so the cards are told apart at a glance
                  rather than by reading two names. */}
              <span className="tcard__preview" aria-hidden="true">
                <span className="tcard__pv-name" />
                <span className="tcard__pv-rule" />
                <span className="tcard__pv-line" />
                <span className="tcard__pv-line tcard__pv-line--short" />
                <span className="tcard__pv-rule" />
                <span className="tcard__pv-line" />
                <span className="tcard__pv-line tcard__pv-line--short" />
              </span>

              <span className="tcard__foot">
                <span className="tcard__name">{template.name}</span>
                <span className="tcard__page">
                  {template.page === 'letter' ? 'US Letter' : 'A4'}
                </span>
              </span>

              {template.badge && (
                <span className="tcard__badge">{template.badge}</span>
              )}

              {template.id === selected && (
                <span className="tcard__check" aria-hidden="true">
                  <Icon name="check" size={14} />
                </span>
              )}
            </button>
          </li>
        ))}
      </ul>

      {current && <p className="rail__desc">{current.description}</p>}

      {/* Reassurance, last. */}
      {current && (
        <>
          <h3 className="rail__subtitle">ATS-safe by construction</h3>
          <ul className="rail__ats">
            {current.ats.map((property) => (
              <li key={property}>
                <Icon name="check" size={14} />
                <span>{property}</span>
              </li>
            ))}
          </ul>
        </>
      )}
    </nav>
  );
}
