import { m } from '../../i18n/index.js';
import { IconPlus } from '@tabler/icons-react';
import { Card } from '@/components/Card';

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
      <div className="library-row library-row--new">
        <button
          type="button"
          className="library-row__new"
          onClick={onStart}
          aria-label={m.letter_write_new()}
        >
          <span className="library-row__new-mark" aria-hidden="true">
            <IconPlus size={18} />
          </span>
          <span className="library-row__main">
            <span className="library-row__title">{m.letter_new()}</span>
            <span className="library-row__sub">{m.letter_new_lede()}</span>
          </span>
        </button>
      </div>
    );
  }
  return (
    <Card interactive className="doc-card doc-card--new">
      <button
        type="button"
        className="doc-new"
        onClick={onStart}
        aria-label={m.letter_write_new()}
      >
        <span className="doc-card__preview doc-new__page">
          <span className="doc-new__mark" aria-hidden="true">
            <IconPlus size={26} />
          </span>
        </span>
        <span className="doc-new__label">{m.letter_new()}</span>
        <span className="doc-new__lede">{m.letter_new_lede()}</span>
      </button>
    </Card>
  );
}
