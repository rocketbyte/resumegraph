import '../../thumbnails.css';

/**
 * Double Column with Logos, at chooser scale.
 *
 * Its own page is Double Column's, so the miniature has one job: show the mark
 * beside each entry, which is the whole of the difference.
 */
export function DoubleColumnLogosThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__head-row">
        <span className="thumb__identity">
          <span className="thumb__name thumb__name--left" />
          <span className="thumb__sub thumb__sub--accent" />
        </span>
        <span className="thumb__disc" />
      </span>

      <span className="thumb__split thumb__split--compact">
        <span className="thumb__col">
          <span className="thumb__head thumb__head--strong" />
          <span className="thumb__rule thumb__rule--heavy" />
          {[0, 1].map((i) => (
            <span key={i} className="thumb__mark-row">
              <span className="thumb__mark" />
              <span className="thumb__mark-body">
                <span className="thumb__line thumb__line--short" />
                <span className="thumb__line" />
              </span>
            </span>
          ))}
        </span>
        <span className="thumb__col">
          <span className="thumb__head thumb__head--strong" />
          <span className="thumb__rule thumb__rule--heavy" />
          <span className="thumb__line" />
          <span className="thumb__chips">
            <span className="thumb__chip thumb__chip--fill" />
            <span className="thumb__chip thumb__chip--fill thumb__chip--wide" />
          </span>
        </span>
      </span>
    </span>
  );
}
