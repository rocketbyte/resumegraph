import '../../thumbnails.css';

/**
 * Harvard, at chooser scale.
 *
 * A drawing of the template's SHAPE, not a rendering of anybody's résumé: a
 * centred name block over a centred contact line, then section headings each
 * underlined by a full-width rule, in one column. The single column is the
 * template's whole claim, so it is the thing the picture has to make obvious.
 *
 * Kept beside `harvard.css` because it depicts what that file decides. A
 * miniature stored with the chooser instead is one the next person to restyle
 * the document has no reason to open.
 */
export function HarvardThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__pad">
        <span className="thumb__name" />
        <span className="thumb__sub" />

        <span className="thumb__head" />
        <span className="thumb__rule" />
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />

        <span className="thumb__head" />
        <span className="thumb__rule" />
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />
      </span>
    </span>
  );
}
