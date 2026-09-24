import '../../thumbnails.css';

/**
 * Elegant, at chooser scale.
 *
 * A painted rail down the right, full height, with the disc at its top. At
 * 5rem the panel is the only thing that registers, which is exactly what the
 * template is.
 */
export function ElegantThumb() {
  return (
    <span className="thumb thumb--panelled" aria-hidden="true">
      <span className="thumb__panel-main">
        <span className="thumb__name thumb__name--left" />
        <span className="thumb__sub thumb__sub--accent" />
        <span className="thumb__head thumb__head--quiet" />
        <span className="thumb__rule" />
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />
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
