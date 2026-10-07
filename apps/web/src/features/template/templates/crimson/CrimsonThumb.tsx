import '../../thumbnails.css';

/**
 * Crimson, at chooser scale.
 *
 * A centred name over a crimson job line and an icon row, then headings that
 * open in crimson beside a rule running on to the margin. The rule beside the
 * heading, not under it, is what tells it from Harvard at 5rem.
 */
export function CrimsonThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__pad">
        <span className="thumb__name" />
        <span className="thumb__sub thumb__sub--crimson" />
        <span className="thumb__sub thumb__sub--thin" />
        {[0, 1].map((i) => (
          <span key={i} className="thumb__body">
            <span className="thumb__ruled">
              <span className="thumb__head thumb__head--crimson" />
              <span className="thumb__rule" />
            </span>
            <span className="thumb__line" />
            <span className="thumb__line thumb__line--short" />
          </span>
        ))}
      </span>
    </span>
  );
}
