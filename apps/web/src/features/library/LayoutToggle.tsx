import { useCallback, useState } from 'react';
import { m } from '../../i18n/index.js';
import { cn } from '@/lib/utils';
import { IconLayoutGrid, IconList } from '@tabler/icons-react';

export type Layout = 'grid' | 'list';

/* Above this, a grid is a wall: the list is the better first view. */
const LIST_ABOVE = 8;

function stored(key: string): Layout | null {
  try {
    const value = localStorage.getItem(key);
    return value === 'grid' || value === 'list' ? value : null;
  } catch {
    return null;
  }
}

/**
 * How this reader likes a library laid out, on this device. Storage can be
 * blocked or cleared, so an unreadable choice is simply no choice, and no
 * choice means a list once the library is long enough to need one.
 */
export function useLibraryLayout(
  key: string,
  count: number,
): [Layout, (layout: Layout) => void] {
  const [chosen, setChosen] = useState<Layout | null>(() => stored(key));
  const choose = useCallback(
    (layout: Layout) => {
      setChosen(layout);
      try {
        localStorage.setItem(key, layout);
      } catch {
        /* Remembered for this visit only. */
      }
    },
    [key],
  );
  return [chosen ?? (count > LIST_ABOVE ? 'list' : 'grid'), choose];
}

/** Grid or list, drawn like the segmented filter beside it. */
export function LayoutToggle({
  layout,
  onChange,
}: {
  layout: Layout;
  onChange: (layout: Layout) => void;
}) {
  return (
    <div
      className="inline-flex gap-(--space-1) rounded-lg bg-(--color-surface-2) p-(--space-1)"
      role="group"
      aria-label={m.layout_label()}
    >
      {(['grid', 'list'] as const).map((option) => (
        <button
          key={option}
          type="button"
          className={cn(
            'inline-flex min-h-9 w-9 cursor-pointer items-center justify-center rounded-(--radius-md) bg-transparent p-0 text-(--color-text-muted) hover:text-(--color-text)',
            layout === option &&
              'bg-(--color-surface) text-(--color-accent) shadow-(--shadow-sm)',
          )}
          aria-pressed={layout === option}
          aria-label={option === 'grid' ? m.layout_grid() : m.layout_list()}
          title={option === 'grid' ? m.layout_grid() : m.layout_list()}
          onClick={() => onChange(option)}
        >
          {option === 'grid' ? (
            <IconLayoutGrid size={18} />
          ) : (
            <IconList size={18} />
          )}
        </button>
      ))}
    </div>
  );
}
