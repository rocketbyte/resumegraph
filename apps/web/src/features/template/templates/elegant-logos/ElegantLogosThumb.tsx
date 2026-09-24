import '../../thumbnails.css';

/**
 * Elegant with Logos, at chooser scale.
 *
 * Elegant's rail, with the mark beside each entry — the whole of what this
 * variant adds, so it is the whole of what the miniature shows.
 */
export function ElegantLogosThumb() {
  return (
    <span className="thumb thumb--panelled" aria-hidden="true">
      <span className="thumb__panel-main">
        <span className="thumb__name thumb__name--left" />
        <span className="thumb__sub thumb__sub--accent" />
        <span className="thumb__head thumb__head--quiet" />
        <span className="thumb__rule" />
        <span className="thumb__mark-row">
          <span className="thumb__mark" />
          <span className="thumb__mark-body">
            <span className="thumb__line thumb__line--short" />
            <span className="thumb__line" />
          </span>
        </span>
        <span className="thumb__head thumb__head--quiet" />
        <span className="thumb__rule" />
        <span className="thumb__line" />
      </span>
      <span className="thumb__panel thumb__panel--navy">
        <span className="thumb__disc thumb__disc--onband" />
        <span className="thumb__line thumb__line--onpanel" />
        <span className="thumb__line thumb__line--onpanel thumb__line--short" />
        <span className="thumb__line thumb__line--onpanel" />
      </span>
    </span>
  );
}
