import type { CoverLetterSummary } from '@resumegraph/core';
import { documentDate } from '../../documentTitle.js';
import {
  CoverLetterMenu,
  type CoverLetterMenuProps,
} from './CoverLetterMenu.js';
import { ApplicationChip } from '../applications/documentLinks.js';
import { m } from '../../i18n/index.js';
import { Card } from '@/components/Card';
import {
  DOC_CARD,
  DOC_FOOT,
  DOC_META,
  DOC_OPEN,
  DOC_PREVIEW,
  DOC_TITLE,
  ROW,
  ROW_ACTIONS,
  ROW_DATE,
  ROW_MAIN,
  ROW_OPEN,
  ROW_SCORE,
  ROW_STATUS,
  ROW_SUB,
  ROW_THUMB,
} from '@/features/library/libraryStyles';
import { cn } from '@/lib/utils';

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
function LetterThumb({ compact = false }: { compact?: boolean }) {
  /* In a row's 2rem thumbnail every stroke is a hairline. */
  const stroke = compact && 'm-0 h-px';
  return (
    <span
      className={cn(
        'flex aspect-[8.5/11] flex-col gap-[3px] bg-white px-[9%] py-[10%]',
        compact && 'gap-px p-[3px]',
      )}
      aria-hidden="true"
    >
      <span
        className={cn(
          'mb-[4px] h-[3px] w-[34%] rounded-[1px] bg-[#2c2c2c]',
          stroke,
        )}
      />
      {[88, 96, 72, 94, 90, 60, 92, 80].map((width, i) => (
        <span
          key={i}
          className={cn(
            'h-[2px] rounded-[1px] bg-[#c8c8c8]',
            (i === 2 || i === 5) && 'mb-[4px]',
            stroke,
          )}
          style={{ width: `${width}%` }}
        />
      ))}
      <span
        className={cn(
          'mt-[2px] h-[3px] w-[26%] rounded-[1px] bg-[#2c2c2c]',
          stroke,
        )}
      />
    </span>
  );
}

/** A letter as a card of the grid — the button opens it, the menu does the rest. */
export function CoverLetterCard(props: CoverLetterItemProps) {
  const { letter, onOpen } = props;
  const title = letterTitle(letter);
  const resumeTitle = sourceOf(title, props.resumeTitle);
  return (
    <Card interactive className={DOC_CARD}>
      <div className={DOC_PREVIEW}>
        <LetterThumb />
      </div>
      <div>
        <p className={DOC_TITLE}>
          <button
            type="button"
            data-slot="card-open"
            className={cn(DOC_OPEN, 'cursor-pointer text-left')}
            aria-label={m.letter_open({ title })}
            onClick={() => onOpen(letter.id)}
          >
            {title}
          </button>
        </p>
        <p className={DOC_META}>{documentDate(letter.created_at)}</p>
        <ApplicationChip kind="cover_letter" id={letter.id} />
      </div>
      <div className={DOC_FOOT}>
        {resumeTitle && (
          <span
            className="min-w-0 overflow-hidden text-(length:--text-xs) text-ellipsis whitespace-nowrap text-(--color-text-muted)"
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
    <div className={ROW}>
      <span className={ROW_THUMB} data-slot="row-thumb" aria-hidden="true">
        <LetterThumb compact />
      </span>
      <div className={ROW_MAIN}>
        <button
          type="button"
          data-slot="row-open"
          className={cn(ROW_OPEN, 'cursor-pointer text-left')}
          aria-label={m.letter_open({ title })}
          onClick={() => onOpen(letter.id)}
        >
          {title}
        </button>
        <span className={ROW_SUB}>
          {resumeTitle
            ? m.letter_from({ title: resumeTitle })
            : m.letter_cover_letter()}
        </span>
        <ApplicationChip kind="cover_letter" id={letter.id} />
      </div>
      <span className={ROW_SCORE} />
      <span className={ROW_STATUS} />
      <span className={ROW_DATE}>{documentDate(letter.created_at)}</span>
      <div className={ROW_ACTIONS}>
        <CoverLetterMenu {...props} title={title} />
      </div>
    </div>
  );
}
