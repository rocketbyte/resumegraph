import { Card, Icon } from '../../ui/index.js';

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
          aria-label="Write a new cover letter"
        >
          <span className="library-row__new-mark" aria-hidden="true">
            <Icon name="add" size={18} />
          </span>
          <span className="library-row__main">
            <span className="library-row__title">New cover letter</span>
            <span className="library-row__sub">
              From a tailored résumé, or from a job posting.
            </span>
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
        aria-label="Write a new cover letter"
      >
        <span className="doc-card__preview doc-new__page">
          <span className="doc-new__mark" aria-hidden="true">
            <Icon name="add" size={26} />
          </span>
        </span>
        <span className="doc-new__label">New cover letter</span>
        <span className="doc-new__lede">
          From a tailored résumé, or from a job posting.
        </span>
      </button>
    </Card>
  );
}
