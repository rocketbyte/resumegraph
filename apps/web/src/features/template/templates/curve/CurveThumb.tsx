import '../../thumbnails.css';

/**
 * Curve, at chooser scale.
 *
 * The name with a framed portrait slot at the right, headings over a green
 * rule that fades out, and every entry hung off its dates beside a small
 * crimson marker.
 */
export function CurveThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__head-row">
        <span className="thumb__identity">
          <span className="thumb__name" />
          <span className="thumb__sub" />
        </span>
        <span className="thumb__frame thumb__frame--fill" />
      </span>
      <span className="thumb__pad thumb__pad--left">
        {[0, 1].map((i) => (
          <span key={i} className="thumb__body">
            <span className="thumb__head" />
            <span className="thumb__rule thumb__rule--fade" />
            {[0, 1].map((j) => (
              <span key={j} className="thumb__tl-row">
                <span className="thumb__tl-when" />
                <span className="thumb__marker" />
                <span className="thumb__tl-what">
                  <span className="thumb__line" />
                </span>
              </span>
            ))}
          </span>
        ))}
      </span>
    </span>
  );
}
