import type { CoverLetterSummary } from '@resumegraph/core';
import { documentDate } from '../../documentTitle.js';
import {
  CoverLetterMenu,
  type CoverLetterMenuProps,
} from './CoverLetterMenu.js';
import { ApplicationChip } from '../applications/documentLinks.js';
import { m } from '../../i18n/index.js';
import { Card } from '@/components/Card';

export type CoverLetterItemProps = Omit<CoverLetterMenuProps, 'title'> & {
  /** The resume it was written from, when that resume is known. */
  resumeTitle?: string;
};

/** What a letter is called: the role it was written for. */
export const letterTitle = (letter: CoverLetterSummary): string =>
  letter.target_role ?? m.letter_cover_letter();

/** "From X" says nothing when X is already the letter's own title. */
const sourceOf = (title: string, resumeTitle?: string): string | undefined =>
  resumeTitle && resumeTitle !== title ? resumeTitle : undefined;

/** A page with a salutation, three paragraphs and a sign-off. */
function LetterThumb() {
  return (
    <span className="letter-thumb" aria-hidden="true">
      <span className="letter-thumb__to" />
      {[88, 96, 72, 94, 90, 60, 92, 80].map((width, i) => (
        <span
          key={i}
          className={
            i === 2 || i === 5
              ? 'letter-thumb__line letter-thumb__line--end'
              : 'letter-thumb__line'
          }
          style={{ width: `${width}%` }}
        />
      ))}
      <span className="letter-thumb__sign" />
    </span>
  );
}

/** A letter as a card of the grid — the button opens it, the menu does the rest. */
export function CoverLetterCard(props: CoverLetterItemProps) {
  const { letter, onOpen } = props;
  const title = letterTitle(letter);
  const resumeTitle = sourceOf(title, props.resumeTitle);
  return (
    <Card interactive className="doc-card">
      <div className="doc-card__preview">
        <LetterThumb />
      </div>
      <div>
        <p className="doc-card__title">
          <button
            type="button"
            className="doc-card__open letter-open"
            aria-label={m.letter_open({ title })}
            onClick={() => onOpen(letter.id)}
          >
            {title}
          </button>
        </p>
        <p className="doc-card__meta">{documentDate(letter.created_at)}</p>
        <ApplicationChip kind="cover_letter" id={letter.id} />
      </div>
      <div className="doc-card__foot">
        {resumeTitle && (
          <span
            className="letter-from"
            title={m.letter_from({ title: resumeTitle })}
          >
            {m.letter_from({ title: resumeTitle })}
          </span>
        )}
        <CoverLetterMenu {...props} title={title} />
      </div>
    </Card>
  );
}

/** A letter as one line of the list view, aligned with the documents' rows. */
export function CoverLetterRow(props: CoverLetterItemProps) {
  const { letter, onOpen } = props;
  const title = letterTitle(letter);
  const resumeTitle = sourceOf(title, props.resumeTitle);
  return (
    <div className="library-row">
      <span className="library-row__thumb" aria-hidden="true">
        <LetterThumb />
      </span>
      <div className="library-row__main">
        <button
          type="button"
          className="library-row__open letter-open"
          aria-label={m.letter_open({ title })}
          onClick={() => onOpen(letter.id)}
        >
          {title}
        </button>
        <span className="library-row__sub">
          {resumeTitle
            ? m.letter_from({ title: resumeTitle })
            : m.letter_cover_letter()}
        </span>
        <ApplicationChip kind="cover_letter" id={letter.id} />
      </div>
      <span className="library-row__score" />
      <span className="library-row__status" />
      <span className="library-row__date">
        {documentDate(letter.created_at)}
      </span>
      <div className="library-row__actions">
        <CoverLetterMenu {...props} title={title} />
      </div>
    </div>
  );
}
