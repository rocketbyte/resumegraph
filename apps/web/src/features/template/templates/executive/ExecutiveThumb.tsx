import '../../thumbnails.css';

/**
 * Executive, at chooser scale.
 *
 * The two things that make it not Harvard, and nothing else: a **navy band**
 * bleeding to the page edges with the monogram square in it, and a **two-column**
 * block under the first heading. At 5rem those are the only differences anyone
 * can actually see, so they are the only ones drawn.
 */
export function ExecutiveThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__band">
        <span className="thumb__mono" />
        <span className="thumb__band-text">
          <span className="thumb__name thumb__name--onband" />
          <span className="thumb__sub thumb__sub--onband" />
        </span>
      </span>

      <span className="thumb__pad">
        <span className="thumb__head thumb__head--accent" />
        {/* Two columns, as the document has them — visual columns over one
            list, which is the distinction its ATS notes turn on. */}
        <span className="thumb__cols">
          <span className="thumb__col">
            <span className="thumb__line" />
            <span className="thumb__line thumb__line--short" />
          </span>
          <span className="thumb__col">
            <span className="thumb__line" />
            <span className="thumb__line thumb__line--short" />
          </span>
        </span>

        <span className="thumb__head thumb__head--accent" />
        <span className="thumb__line" />
        <span className="thumb__line thumb__line--short" />
      </span>
    </span>
  );
}
