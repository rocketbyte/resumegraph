import '../../thumbnails.css';

/**
 * Cobalt, at chooser scale.
 *
 * This miniature has a harder job than the other three. They each have a band —
 * a block of colour that reads as a template at 5rem before anything else
 * registers — and this template deliberately has none (`design.md`, decision 2).
 * So it has to earn its distinctiveness from structure, and the three things
 * that do that are: the **crest** beside two name lines, the **hairline** that
 * closes the header, and a body split with the **narrow rail on the LEFT** —
 * which is the one arrangement no other template in the catalog has.
 *
 * The headings are drawn in the accent with a rule under each, because at this
 * size the accent-on-white heading is the page's only colour and dropping it
 * would leave a miniature indistinguishable from Harvard's.
 */
export function CobaltThumb() {
  return (
    <span className="thumb" aria-hidden="true">
      <span className="thumb__crown-row">
        <span className="thumb__crest" />
        <span className="thumb__crown-name">
          <span className="thumb__name thumb__name--cobalt" />
          <span className="thumb__name thumb__name--cobalt thumb__name--half" />
        </span>
      </span>
      <span className="thumb__hair" />

      {/* Rail first, exactly as the document writes it. */}
      <span className="thumb__split thumb__split--railfirst">
        <span className="thumb__rail-left">
          <span className="thumb__head thumb__head--cobalt" />
          <span className="thumb__rule thumb__rule--faint" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--cobalt" />
          <span className="thumb__rule thumb__rule--faint" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
        </span>
        <span className="thumb__main-right">
          <span className="thumb__head thumb__head--cobalt" />
          <span className="thumb__rule thumb__rule--faint" />
          <span className="thumb__line" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
          <span className="thumb__head thumb__head--cobalt" />
          <span className="thumb__rule thumb__rule--faint" />
          <span className="thumb__line" />
          <span className="thumb__line thumb__line--short" />
        </span>
      </span>
    </span>
  );
}
