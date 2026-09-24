import '../../thumbnails.css';

/**
 * Double Column, at chooser scale.
 *
 * Heavy ruled headings in both columns — the thing that separates it from
 * Modern's hairlines at this size — and filled chips rather than outlined.
 */
export function DoubleColumnThumb() {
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
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--strong" />
          <span className="thumb__rule thumb__rule--heavy" />
          <span className="thumb__line" />
        </span>
        <span className="thumb__col">
          <span className="thumb__head thumb__head--strong" />
          <span className="thumb__rule thumb__rule--heavy" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__chips">
            <span className="thumb__chip thumb__chip--fill" />
            <span className="thumb__chip thumb__chip--fill thumb__chip--wide" />
          </span>
        </span>
      </span>
    </span>
  );
}
