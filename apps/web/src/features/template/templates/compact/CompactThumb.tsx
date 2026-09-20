import '../../thumbnails.css';

/**
 * Compact, at chooser scale.
 *
 * Two columns with the wide one on the LEFT, and a rail of chips — the two
 * things that tell it from Meridian, whose rail carries keywords as lines, and
 * from Cobalt, whose narrow column is on the other side.
 */
export function CompactThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__pad thumb__pad--left">
        <span className="thumb__name thumb__name--left" />
        <span className="thumb__sub thumb__sub--left thumb__sub--accent" />
      </span>

      <span className="thumb__split thumb__split--compact">
        <span className="thumb__col">
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__line" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
        </span>
        <span className="thumb__col">
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__chips">
            <span className="thumb__chip" />
            <span className="thumb__chip" />
            <span className="thumb__chip thumb__chip--wide" />
            <span className="thumb__chip" />
          </span>
        </span>
      </span>
    </span>
  );
}
