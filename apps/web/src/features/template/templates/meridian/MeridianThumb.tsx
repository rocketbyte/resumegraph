import '../../thumbnails.css';

/**
 * Meridian, at chooser scale.
 *
 * The three things that make it neither Harvard nor Executive, and nothing else:
 * a **charcoal crown band** bleeding to the page edges with the monogram centred
 * in it, the **accent rule** directly beneath it, and a body **split by a
 * divider** into a wide column and a narrow rail. At 5rem those are the only
 * differences anyone can actually see, so they are the only ones drawn.
 */
export function MeridianThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__crown">
        <span className="thumb__crown-mono" />
        <span className="thumb__name thumb__name--onband" />
      </span>
      <span className="thumb__accent" />

      <span className="thumb__split">
        <span className="thumb__split-main">
          <span className="thumb__head" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
        </span>
        {/* The rail, and the hairline it hangs off — the divider is this
            element's border, exactly as it is in the document. */}
        <span className="thumb__split-rail">
          <span className="thumb__head" />
          <span className="thumb__line" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
        </span>
      </span>
    </span>
  );
}
