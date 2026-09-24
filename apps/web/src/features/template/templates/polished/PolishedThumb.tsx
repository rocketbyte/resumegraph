import '../../thumbnails.css';

/**
 * Polished, at chooser scale.
 *
 * The rail is on the LEFT and carries the name, which is what tells it from
 * Elegant at a size where both are mostly a painted panel.
 */
export function PolishedThumb() {
  return (
    <span className="thumb thumb--panelled" aria-hidden="true">
      <span className="thumb__panel thumb__panel--teal">
        <span className="thumb__name thumb__name--onband" />
        <span className="thumb__disc thumb__disc--onband" />
        <span className="thumb__line thumb__line--onpanel" />
        <span className="thumb__line thumb__line--onpanel thumb__line--short" />
      </span>
      <span className="thumb__panel-main">
        {/* No name here: it heads the rail. */}
        <span className="thumb__sub thumb__sub--accent" />
        <span className="thumb__head thumb__head--quiet" />
        <span className="thumb__rule" />
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />
        <span className="thumb__head thumb__head--quiet" />
        <span className="thumb__rule" />
        <span className="thumb__line" />
      </span>
    </span>
  );
}
