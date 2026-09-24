import '../../thumbnails.css';

/**
 * Ivy League, at chooser scale.
 *
 * Harvard's neighbour in the catalog and its nearest rival in a 5rem picture,
 * so the miniature has to show the two things that differ: the heading is
 * CENTRED over its rule rather than sitting left of it, and each entry draws
 * its dates as a short mark out at the right margin.
 */
export function IvyThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__pad">
        <span className="thumb__name" />
        <span className="thumb__sub" />
        <span className="thumb__sub thumb__sub--thin" />

        <span className="thumb__head thumb__head--centre" />
        <span className="thumb__rule thumb__rule--ink" />
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />

        <span className="thumb__head thumb__head--centre" />
        <span className="thumb__rule thumb__rule--ink" />
        <span className="thumb__corners">
          <span className="thumb__line thumb__line--half" />
          <span className="thumb__line thumb__line--tick" />
        </span>
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />
      </span>
    </span>
  );
}
