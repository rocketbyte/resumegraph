import '../../thumbnails.css';

/**
 * Stylish, at chooser scale.
 *
 * The narrow rail on the LEFT with a ring beside each highlight, the disc
 * where the portrait sits, and ruled headings — the arrangement that tells it
 * from Modern, whose rail is on the other side.
 */
export function StylishThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__head-row">
        <span className="thumb__identity">
          <span className="thumb__name thumb__name--left" />
          <span className="thumb__sub thumb__sub--accent" />
        </span>
        <span className="thumb__disc" />
      </span>

      <span className="thumb__split thumb__split--compact thumb__split--railfirst">
        <span className="thumb__col">
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          <span className="thumb__ring-row">
            <span className="thumb__ring" />
            <span className="thumb__line thumb__line--half" />
          </span>
          <span className="thumb__line" />
          <span className="thumb__chips">
            <span className="thumb__chip thumb__chip--wide" />
            <span className="thumb__chip" />
          </span>
        </span>
        <span className="thumb__col">
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
        </span>
      </span>
    </span>
  );
}
