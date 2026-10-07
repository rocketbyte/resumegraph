import '../../thumbnails.css';

/**
 * Portrait, at chooser scale.
 *
 * A grey sidebar the full height of the page, a large disc for the initials
 * at its head and the name in blue, beside a body whose headings open in a
 * filled tab.
 */
export function PortraitThumb() {
  return (
    <span className="thumb thumb--panelled" aria-hidden="true">
      <span className="thumb__panel thumb__panel--grey">
        <span className="thumb__disc thumb__disc--big" />
        <span className="thumb__name thumb__name--steel" />
        <span className="thumb__line thumb__line--grey" />
        <span className="thumb__line thumb__line--grey thumb__line--short" />
        <span className="thumb__line thumb__line--grey" />
      </span>
      <span className="thumb__panel-main">
        {[0, 1, 2].map((i) => (
          <span key={i} className="thumb__body">
            <span className="thumb__tab" />
            <span className="thumb__line" />
            <span className="thumb__line thumb__line--short" />
          </span>
        ))}
      </span>
    </span>
  );
}
