import { m } from '../../i18n/index.js';
import { IconPlus } from '@tabler/icons-react';
import { Card } from '@/components/Card';
import {
  NEW_BUTTON,
  NEW_CARD,
  NEW_LABEL,
  NEW_LEDE,
  NEW_MARK,
  NEW_PAGE,
  ROW_MAIN,
  ROW_NEW,
  ROW_NEW_BUTTON,
  ROW_NEW_MARK,
  ROW_SUB,
  ROW_TITLE,
} from '@/features/library/libraryStyles';

/**
 * The way into a new letter, first in the library — the same tile and row
 * shape "New resume" takes among the documents.
 */
export function NewLetterEntry({
  variant,
  onStart,
}: {
  variant: 'card' | 'row';
  onStart: () => void;
}) {
  if (variant === 'row') {
    return (
      <div className={ROW_NEW}>
        <button
          type="button"
          className={ROW_NEW_BUTTON}
          onClick={onStart}
          aria-label={m.letter_write_new()}
        >
          <span className={ROW_NEW_MARK} aria-hidden="true">
            <IconPlus size={18} />
          </span>
          <span className={ROW_MAIN}>
            <span className={ROW_TITLE}>{m.letter_new()}</span>
            <span className={ROW_SUB}>{m.letter_new_lede()}</span>
          </span>
        </button>
      </div>
    );
  }
  return (
    <Card interactive className={NEW_CARD}>
      <button
        type="button"
        className={NEW_BUTTON}
        onClick={onStart}
        aria-label={m.letter_write_new()}
      >
        <span className={NEW_PAGE}>
          <span className={NEW_MARK} aria-hidden="true">
            <IconPlus size={26} />
          </span>
        </span>
        <span className={NEW_LABEL}>{m.letter_new()}</span>
        <span className={NEW_LEDE}>{m.letter_new_lede()}</span>
      </button>
    </Card>
  );
}
