import '../../thumbnails.css';

/**
 * Classic, at chooser scale.
 *
 * The page has no band, no rule and no sidebar, so what the miniature has to
 * show is the one mark it does make: the accent line under each entry's role,
 * with the dates out at the right margin.
 */
export function ClassicThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__pad thumb__pad--left">
        <span className="thumb__name thumb__name--left" />
        <span className="thumb__sub thumb__sub--left" />

        <span className="thumb__head thumb__head--quiet" />
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />

        <span className="thumb__head thumb__head--quiet" />
        <span className="thumb__corners">
          <span className="thumb__line thumb__line--half" />
          <span className="thumb__line thumb__line--tick" />
        </span>
        <span className="thumb__line thumb__line--accent" />
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />
      </span>
    </span>
  );
}
