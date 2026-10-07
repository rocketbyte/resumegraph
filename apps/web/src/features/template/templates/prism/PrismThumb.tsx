import '../../thumbnails.css';

/**
 * Prism, at chooser scale.
 *
 * A charcoal band carrying the name, then a narrow right-aligned label
 * column at the left beside the body, whose headings open in a colour of
 * their own.
 */
export function PrismThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__crown thumb__crown--tall">
        <span className="thumb__name thumb__name--onband" />
        <span className="thumb__crown-mono" />
      </span>
      <span className="thumb__split">
        <span className="thumb__rail-left thumb__rail-left--end">
          <span className="thumb__head thumb__head--end" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--end" />
          <span className="thumb__line thumb__line--short" />
        </span>
        <span className="thumb__main-right">
          <span className="thumb__head thumb__head--magenta" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--sky" />
          <span className="thumb__line" />
          <span className="thumb__line" />
        </span>
      </span>
    </span>
  );
}
