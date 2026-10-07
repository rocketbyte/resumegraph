import '../../thumbnails.css';

/**
 * Scholar, at chooser scale.
 *
 * A centred blue name over centred contact lines, then blue headings at the
 * left over a full-width rule, in one column.
 */
export function ScholarThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__pad">
        <span className="thumb__name thumb__name--blue" />
        <span className="thumb__sub" />
        <span className="thumb__sub thumb__sub--thin" />
        {[0, 1].map((i) => (
          <span key={i} className="thumb__body">
            <span className="thumb__head thumb__head--blue" />
            <span className="thumb__rule thumb__rule--blue" />
            <span className="thumb__corners">
              <span className="thumb__line thumb__line--half" />
              <span className="thumb__line thumb__line--tick" />
            </span>
            <span className="thumb__line" />
          </span>
        ))}
      </span>
    </span>
  );
}
