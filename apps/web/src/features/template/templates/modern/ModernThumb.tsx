import '../../thumbnails.css';

/**
 * Modern, at chooser scale.
 *
 * Two things carry it at 5rem: the disc where the portrait sits, and the rule
 * under every heading in both columns. Nothing else in the catalog has both.
 */
export function ModernThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__head-row">
        <span className="thumb__identity">
          <span className="thumb__name thumb__name--navy" />
          <span className="thumb__sub thumb__sub--orange" />
        </span>
        <span className="thumb__disc" />
      </span>

      <span className="thumb__split thumb__split--compact">
        <span className="thumb__col">
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          <span className="thumb__line" />
        </span>
        <span className="thumb__col">
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          <span className="thumb__line" />
          <span className="thumb__chips">
            <span className="thumb__chip" />
            <span className="thumb__chip thumb__chip--wide" />
          </span>
        </span>
      </span>
    </span>
  );
}
