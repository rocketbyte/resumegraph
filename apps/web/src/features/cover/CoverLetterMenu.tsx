import type { CoverLetterSummary } from '@resumegraph/core';
import type { CoverLetterClient } from '../../api.js';
import { ItemMenu, ItemMenuItem } from '../../components/ItemMenu.js';
import { m } from '../../i18n/index.js';
import { IconFileText, IconMail } from '@tabler/icons-react';

export interface CoverLetterMenuProps {
  letter: CoverLetterSummary;
  title: string;
  client: Pick<CoverLetterClient, 'archiveCoverLetter' | 'deleteCoverLetter'>;
  onOpen: (id: string) => void;
  onArchived: (id: string, archivedAt: string | null) => void;
  onDeleted: (id: string) => void;
}

/** A cover letter's menu: open it or its resume, then the shared entries. */
export function CoverLetterMenu({
  letter,
  title,
  client,
  onOpen,
  onArchived,
  onDeleted,
}: CoverLetterMenuProps) {
  return (
    <ItemMenu
      title={title}
      label={m.letter_actions()}
      archived={Boolean(letter.archived_at)}
      onArchive={async (archived) => {
        onArchived(
          letter.id,
          await client.archiveCoverLetter(letter.id, archived),
        );
      }}
      onDelete={async () => {
        await client.deleteCoverLetter(letter.id);
        onDeleted(letter.id);
      }}
      deleteNotice={<p>{m.letter_delete_notice()}</p>}
    >
      {() => (
        <>
          <ItemMenuItem icon={IconMail} onSelect={() => onOpen(letter.id)}>
            {m.menu_open()}
          </ItemMenuItem>
          {/* A letter from a posting was written from no resume. */}
          {letter.run_id && (
            <ItemMenuItem icon={IconFileText} to={`/resumes/${letter.run_id}`}>
              {m.letter_open_resume()}
            </ItemMenuItem>
          )}
        </>
      )}
    </ItemMenu>
  );
}
