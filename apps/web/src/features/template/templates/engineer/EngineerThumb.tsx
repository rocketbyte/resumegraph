import '../../thumbnails.css';

/**
 * Engineer, at chooser scale.
 *
 * A centred serif name over one contact line, small-capital headings over a
 * hairline, and entries set as four corners: dense, plain and one column.
 */
export function EngineerThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__pad">
        <span className="thumb__name" />
        <span className="thumb__sub thumb__sub--thin" />
        {[0, 1].map((i) => (
          <span key={i} className="thumb__body">
            <span className="thumb__head thumb__head--quiet" />
            <span className="thumb__rule thumb__rule--ink" />
            <span className="thumb__corners">
              <span className="thumb__line thumb__line--half" />
              <span className="thumb__line thumb__line--tick" />
            </span>
            <span className="thumb__line" />
            <span className="thumb__line thumb__line--short" />
          </span>
        ))}
      </span>
    </span>
  );
}
