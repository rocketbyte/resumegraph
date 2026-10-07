import '../../thumbnails.css';

/**
 * Hipster, at chooser scale.
 *
 * A charcoal name band over a grey sidebar with the initials' disc and small
 * coloured labels, beside a work history hung off a dated spine.
 */
export function HipsterThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__crown">
        <span className="thumb__name thumb__name--onband" />
      </span>
      <span className="thumb__beside">
        <span className="thumb__panel thumb__panel--grey">
          <span className="thumb__disc" />
          <span className="thumb__label" />
          <span className="thumb__line thumb__line--grey" />
          <span className="thumb__label" />
          <span className="thumb__line thumb__line--grey" />
        </span>
        <span className="thumb__panel-main">
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          {[0, 1].map((i) => (
            <span key={i} className="thumb__tl-row">
              <span className="thumb__tl-when" />
              <span className="thumb__tl-spine" />
              <span className="thumb__tl-what">
                <span className="thumb__line" />
                <span className="thumb__line thumb__line--short" />
              </span>
            </span>
          ))}
        </span>
      </span>
    </span>
  );
}
