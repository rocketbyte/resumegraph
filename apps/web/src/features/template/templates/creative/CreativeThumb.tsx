import '../../thumbnails.css';

/**
 * Creative, at chooser scale.
 *
 * A band carrying the name and a disc, over two columns. Executive has a band
 * too, so what separates them here is the disc on it and the split beneath.
 */
export function CreativeThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__band thumb__band--creative">
        <span className="thumb__identity">
          <span className="thumb__name thumb__name--onband" />
          <span className="thumb__sub thumb__sub--onband" />
        </span>
        <span className="thumb__disc thumb__disc--onband" />
      </span>

      <span className="thumb__split thumb__split--compact">
        <span className="thumb__col">
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          <span className="thumb__line" />
        </span>
        <span className="thumb__col">
          <span className="thumb__head thumb__head--quiet" />
          <span className="thumb__rule" />
          <span className="thumb__line" />
          <span className="thumb__chips">
            <span className="thumb__chip" />
            <span className="thumb__chip thumb__chip--wide" />
          </span>
        </span>
      </span>
    </span>
  );
}
