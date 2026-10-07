import '../../thumbnails.css';

/**
 * Alta, at chooser scale.
 *
 * A heavy name over a coloured tagline with a disc at the right, then two
 * columns under gold-ruled headings: the work history wide, the rail with
 * its level dots narrow.
 */
export function AltaThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__head-row">
        <span className="thumb__identity">
          <span className="thumb__name thumb__name--heavy" />
          <span className="thumb__sub thumb__sub--maroon" />
        </span>
        <span className="thumb__disc thumb__disc--sand" />
      </span>
      <span className="thumb__split thumb__split--compact">
        <span className="thumb__col">
          <span className="thumb__head thumb__head--maroon" />
          <span className="thumb__rule thumb__rule--gold" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--maroon" />
          <span className="thumb__rule thumb__rule--gold" />
          <span className="thumb__line" />
        </span>
        <span className="thumb__col">
          <span className="thumb__head thumb__head--maroon" />
          <span className="thumb__rule thumb__rule--gold" />
          <span className="thumb__chips">
            <span className="thumb__chip" />
            <span className="thumb__chip thumb__chip--wide" />
          </span>
          <span className="thumb__head thumb__head--maroon" />
          <span className="thumb__rule thumb__rule--gold" />
          <span className="thumb__dots" />
        </span>
      </span>
    </span>
  );
}
