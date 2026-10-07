import '../../thumbnails.css';

/**
 * Academic, at chooser scale.
 *
 * The name at the left with the contact block and the initials' frame at the
 * right, then headings led by a green bar sitting in the date margin, and
 * every entry hung off its dates.
 */
export function AcademicThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__head-row">
        <span className="thumb__identity">
          <span className="thumb__name" />
          <span className="thumb__sub" />
        </span>
        <span className="thumb__frame" />
      </span>
      <span className="thumb__pad thumb__pad--left">
        {[0, 1].map((i) => (
          <span key={i} className="thumb__body">
            <span className="thumb__ruled">
              <span className="thumb__bar thumb__bar--green" />
              <span className="thumb__head thumb__head--green" />
            </span>
            <span className="thumb__tl-row">
              <span className="thumb__tl-when" />
              <span className="thumb__tl-what">
                <span className="thumb__line" />
                <span className="thumb__line thumb__line--short" />
              </span>
            </span>
          </span>
        ))}
      </span>
    </span>
  );
}
