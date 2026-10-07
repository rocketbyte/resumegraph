import '../../thumbnails.css';

/**
 * Split, at chooser scale.
 *
 * An oversized light name over a full-width hairline, then a narrow column
 * on the left beside the wide one — the left column is written first.
 */
export function SplitThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__pad">
        <span className="thumb__name thumb__name--light" />
        <span className="thumb__sub thumb__sub--thin" />
      </span>
      <span className="thumb__hair" />
      <span className="thumb__split">
        <span className="thumb__rail-left">
          <span className="thumb__head thumb__head--light" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--light" />
          <span className="thumb__line" />
        </span>
        <span className="thumb__main-right">
          <span className="thumb__head thumb__head--light" />
          <span className="thumb__line" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--light" />
          <span className="thumb__line" />
        </span>
      </span>
    </span>
  );
}
