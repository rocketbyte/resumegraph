import { orderedTemplates, type TemplateId } from '@cvgs/core';
import { Icon } from '../../ui/index.js';

export interface TemplateRailProps {
  selected: TemplateId;
  onSelect: (id: TemplateId) => void;
}

/**
 * The template picker, rendered from the framework-free catalog in `@cvgs/core`.
 *
 * Built as a list even while the catalog holds one entry: the point of the
 * catalog is that template #2 is a data change, and a rail that special-cases
 * "the only template" would be the first thing to rewrite.
 */
export function TemplateRail({ selected, onSelect }: TemplateRailProps) {
  return (
    <nav className="tpl-rail" aria-label="Resume templates">
      <h2 className="tpl-rail__title">Template</h2>
      <ul className="tpl-rail__list">
        {orderedTemplates().map(({ id, details }) => (
          <li key={id}>
            <button
              type="button"
              className="tpl-rail__card"
              aria-pressed={id === selected}
              onClick={() => onSelect(id)}
            >
              <span className="tpl-rail__head">
                <span className="tpl-rail__name">{details.name}</span>
                {id === selected && <Icon name="check" size={16} />}
              </span>
              <span className="tpl-rail__desc">{details.description}</span>
              <span className="tpl-rail__page">
                {details.page === 'letter' ? 'US Letter' : 'A4'}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {/* The ATS properties are the reason to trust the output, so they are on
          the surface rather than in a tooltip. */}
      <h3 className="tpl-rail__subtitle">ATS-safe by construction</h3>
      <ul className="tpl-rail__ats">
        {orderedTemplates()
          .find((t) => t.id === selected)
          ?.details.ats.map((property) => (
            <li key={property}>
              <Icon name="check" size={14} />
              <span>{property}</span>
            </li>
          ))}
      </ul>
    </nav>
  );
}
