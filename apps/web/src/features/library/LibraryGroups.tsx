import { useMemo, type ReactNode } from 'react';

import { useActiveZone } from '../../i18n/index.js';
import { groupByRecency } from './groups.js';
import type { Layout } from './LayoutToggle.js';
import {
  CARD_LIST,
  LIBRARY,
  LIBRARY_GROUP,
  LIBRARY_GROUP_COUNT,
  LIBRARY_GROUP_TITLE,
  ROW_LIST,
} from './libraryStyles.js';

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
  const zone = useActiveZone();
  const groups = useMemo(
    () => groupByRecency(items, new Date(), zone),
    [items, zone],
  );

  return (
    <div className={LIBRARY}>
      {groups.map((group, index) => (
        <section
          key={group.key}
          className={LIBRARY_GROUP}
          aria-label={group.label}
        >
          <h2 className={LIBRARY_GROUP_TITLE}>
            {group.label}
            <span className={LIBRARY_GROUP_COUNT}>{group.items.length}</span>
          </h2>
          <ul className={layout === 'grid' ? CARD_LIST : ROW_LIST}>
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
