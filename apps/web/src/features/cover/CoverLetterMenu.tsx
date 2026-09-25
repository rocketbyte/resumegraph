import { Link } from 'react-router-dom';
import type { CoverLetterSummary } from '@cvgs/core';
import type { CoverLetterClient } from '../../api.js';
import { ItemMenu } from '../../components/ItemMenu.js';
import { Icon } from '../../ui/index.js';
import { m } from '../../i18n/index.js';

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
      {(close) => (
        <>
          <button
            type="button"
            role="menuitem"
            className="doc-menu__item"
            onClick={() => {
              close();
              onOpen(letter.id);
            }}
          >
            <Icon name="mail" size={16} />
            {m.menu_open()}
          </button>
          {/* A letter from a posting was written from no resume. */}
          {letter.run_id && (
            <Link
              to={`/resumes/${letter.run_id}`}
              role="menuitem"
              className="doc-menu__item"
              onClick={close}
            >
              <Icon name="description" size={16} />
              {m.letter_open_resume()}
            </Link>
          )}
        </>
      )}
    </ItemMenu>
  );
}
