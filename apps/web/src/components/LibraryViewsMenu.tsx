import { IconArchive, IconDotsVertical } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { m } from '../i18n/index.js';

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
  const archived = view === 'archived';

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            variant="outline"
            size="icon-lg"
            aria-label={m.views_more()}
            title={m.views_more()}
            className={cn(
              'cursor-pointer rounded-[12px] text-(--color-text-muted) dark:border-border',
              archived && 'text-primary',
            )}
          />
        }
      >
        <IconDotsVertical />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" aria-label={m.views_library()}>
        <DropdownMenuCheckboxItem
          checked={archived}
          onCheckedChange={(checked) => onView(checked ? 'archived' : 'active')}
        >
          <IconArchive />
          {m.views_archived()}
        </DropdownMenuCheckboxItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
