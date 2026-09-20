import '../../thumbnails.css';

/**
 * Timeline, at chooser scale.
 *
 * One column, and the thing that names it: a dated column at the left with a
 * ruled spine and a dot per entry. At 5rem the spine is the only mark that
 * registers, so it is drawn at full strength.
 */
export function TimelineThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__pad thumb__pad--left">
        <span className="thumb__name thumb__name--left" />
        <span className="thumb__sub thumb__sub--left thumb__sub--amber" />

        <span className="thumb__head thumb__head--quiet" />
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />

        <span className="thumb__head thumb__head--quiet" />
        {[0, 1].map((i) => (
          <span key={i} className="thumb__tl-row">
            <span className="thumb__tl-when" />
            <span className="thumb__tl-spine">
              <span className="thumb__tl-dot" />
            </span>
            <span className="thumb__tl-what">
              <span className="thumb__line thumb__line--short" />
              <span className="thumb__line" />
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
