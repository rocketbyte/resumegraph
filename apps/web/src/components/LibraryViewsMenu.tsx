import { useCallback, useRef, useState } from 'react';
import { useDismiss } from '../ui/index.js';
import { m } from '../i18n/index.js';
import { cn } from '@/lib/utils';
import { IconArchive, IconCheck, IconDotsVertical } from '@tabler/icons-react';

export type LibraryView = 'active' | 'archived';

export interface LibraryViewsMenuProps {
  view: LibraryView;
  onView: (view: LibraryView) => void;
}

/**
 * More ways to look at the library, behind one button beside the filters.
 *
 * A menu rather than another segment: the segments answer "how was it made",
 * which every document has an answer to. These are views a candidate reaches
 * for occasionally, and a row of them would crowd the question asked daily off
 * a narrow screen.
 */
export function LibraryViewsMenu({ view, onView }: LibraryViewsMenuProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const close = useCallback(() => setOpen(false), []);
  useDismiss(open, root, close);

  const archived = view === 'archived';

  return (
    <div className="doc-menu library-views" ref={root}>
      <button
        type="button"
        className={cn(
          'library-views__trigger',
          archived && 'library-views__trigger--on',
        )}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={m.views_more()}
        title={m.views_more()}
        onClick={() => setOpen((v) => !v)}
      >
        <IconDotsVertical size={22} strokeWidth={2.5} />
      </button>

      {open && (
        <div
          className="doc-menu__list library-views__list"
          role="menu"
          aria-label={m.views_library()}
        >
          <button
            type="button"
            role="menuitemcheckbox"
            aria-checked={archived}
            className="doc-menu__item"
            onClick={() => {
              close();
              onView(archived ? 'active' : 'archived');
            }}
          >
            <IconArchive size={16} />
            {m.views_archived()}
            {archived && (
              <IconCheck size={16} className="library-views__check" />
            )}
          </button>
        </div>
      )}
    </div>
  );
}
