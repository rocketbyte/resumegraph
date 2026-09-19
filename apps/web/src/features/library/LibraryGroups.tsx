import { useMemo, type ReactNode } from 'react';
import { cx } from '../../ui/index.js';
import { groupByRecency } from './groups.js';
import type { Layout } from './LayoutToggle.js';
import './library.css';

export interface LibraryGroupsProps<T extends { created_at: string }> {
  items: readonly T[];
  layout: Layout;
  keyOf: (item: T) => string;
  renderCard: (item: T) => ReactNode;
  renderRow: (item: T) => ReactNode;
  /** An entry placed first in the first group, such as "New resume". */
  lead?: ReactNode;
}

/**
 * A library's items under their date headings, as cards or as rows — the one
 * layout the documents and the cover letters share.
 */
export function LibraryGroups<T extends { created_at: string }>({
  items,
  layout,
  keyOf,
  renderCard,
  renderRow,
  lead,
}: LibraryGroupsProps<T>) {
  const groups = useMemo(() => groupByRecency(items), [items]);

  return (
    <div className={cx('library', `library--${layout}`)}>
      {groups.map((group, index) => (
        <section
          key={group.key}
          className="library-group"
          aria-label={group.label}
        >
          <h2 className="library-group__title">
            {group.label}
            <span className="library-group__count">{group.items.length}</span>
          </h2>
          <ul className={layout === 'grid' ? 'resume-list' : 'library-rows'}>
            {index === 0 && lead && <li>{lead}</li>}
            {group.items.map((item) => (
              <li key={keyOf(item)}>
                {layout === 'grid' ? renderCard(item) : renderRow(item)}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
