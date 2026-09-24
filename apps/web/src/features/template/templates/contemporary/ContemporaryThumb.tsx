import '../../thumbnails.css';

/**
 * Contemporary, at chooser scale.
 *
 * The disc sits BESIDE the name rather than opposite it, and each heading is
 * marked by a short accent rule instead of a line across the column — the two
 * things that separate it from Stylish at this size.
 */
export function ContemporaryThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__head-row">
        <span className="thumb__disc" />
        <span className="thumb__identity">
          <span className="thumb__name thumb__name--left" />
          <span className="thumb__pill" />
        </span>
      </span>

      <span className="thumb__split thumb__split--compact thumb__split--railfirst">
        <span className="thumb__col">
          <span className="thumb__head thumb__head--tick" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--tick" />
          <span className="thumb__line" />
          <span className="thumb__chips">
            <span className="thumb__chip thumb__chip--wide" />
            <span className="thumb__chip" />
          </span>
        </span>
        <span className="thumb__col">
          <span className="thumb__head thumb__head--tick" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--tick" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
        </span>
      </span>
    </span>
  );
}
