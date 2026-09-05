import { cx } from './cx.js';

/**
 * The product's logo — the same one the landing page shows.
 *
 * The app used to draw two different marks and neither was the logo: the rail
 * showed the `description` glyph on a gradient chip, and the signed-out panel
 * showed the letters "cv" on another. A visitor who arrived from the marketing
 * site met a third brand on the screen they signed in to.
 *
 * The paths are `apps/marketing/public/favicon.svg` verbatim — that file is the
 * canonical asset (it is also what `logo.png` and the schema.org `logo` are cut
 * from), and `BrandMark.spec.tsx` fails if the two drift apart. It is copied
 * rather than imported because `scope:web` and `scope:marketing` cannot depend
 * on each other and the token library (`scope:design`) is CSS-only, so there is
 * no shared home for it that the workspace's boundaries allow. The test is what
 * makes the copy safe.
 *
 * One known variant, left alone: the marketing masthead and footer inline a
 * DECIMATED blob outline (430 bytes against this one's 1340) to keep the page
 * light. The document glyph is byte-identical and the silhouette reads the
 * same, so this is not drift — but it does mean `favicon.svg`, not the
 * landing page's markup, is the thing to change if the logo is ever redrawn.
 *
 * The colours are LITERAL, in both themes, and that is deliberate: a logo is a
 * fixed asset, not a themed surface. `#5170ff` is the mark's own blue — close
 * to the accent but not the same value, exactly as on the landing page — and
 * the strokes are white because they are cut out of the blob, not drawn on the
 * page behind it. The blob IS the silhouette, so nothing goes behind it.
 */
export interface BrandMarkProps {
  /**
   * Accessible name. Omit when the mark sits beside the product's name in
   * text, which is the usual case — then it is decoration and is hidden.
   */
  label?: string;
  className?: string;
}

export function BrandMark({ label, className }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 500 500"
      className={cx('brand-mark', className)}
      {...(label
        ? { role: 'img', 'aria-label': label }
        : { 'aria-hidden': true, focusable: false })}
    >
      <path
        fill="#5170ff"
        stroke="none"
        d="M279 15C288.5 14.5 298.8 15.3 308 17C317.2 18.7 325.3 21.2 334 25C342.7 28.8 351.5 33.3 360 40C368.5 46.7 377 53.2 385 65C393 76.8 401.3 91.8 408 111C414.7 130.2 420.2 162.3 425 180C429.8 197.7 428.7 196.7 437 217C445.3 237.3 466.3 279.5 475 302C483.7 324.5 486.7 336.2 489 352C491.3 367.8 490 385.8 489 397C488 408.2 485.2 413 483 419C480.8 425 478.3 429 476 433C473.7 437 473.8 438 469 443C464.2 448 455.8 457.5 447 463C438.2 468.5 426.3 473.7 416 476C405.7 478.3 394.7 478.3 385 477C375.3 475.7 371.3 474.3 358 468C344.7 461.7 320.3 445.5 305 439C289.7 432.5 275.5 431 266 429C256.5 427 257.8 427 248 427C238.2 427 224.7 425.8 207 429C189.3 432.2 159.3 442.3 142 446C124.7 449.7 112.8 450.5 103 451C93.2 451.5 89.8 450.3 83 449C76.2 447.7 68.5 445.8 62 443C55.5 440.2 49.2 436 44 432C38.8 428 34.7 423.3 31 419C27.3 414.7 25.2 412.2 22 406C18.8 399.8 14.2 389.2 12 382C9.8 374.8 9.3 369.2 9 363C8.7 356.8 8.8 351.3 10 345C11.2 338.7 13.5 330.8 16 325C18.5 319.2 22.2 314.5 25 310C27.8 305.5 27.8 303.8 33 298C38.2 292.2 46.5 283.5 56 275C65.5 266.5 80 256 90 247C100 238 110 227.7 116 221C122 214.3 121.8 214.3 126 207C130.2 199.7 134.2 194.8 141 177C147.8 159.2 161.2 116 167 100C172.8 84 172 87.8 176 81C180 74.2 186 65.2 191 59C196 52.8 200 48.8 206 44C212 39.2 219.5 34 227 30C234.5 26 242.3 22.5 251 20C259.7 17.5 269.5 15.5 279 15Z"
      />
      <g
        fill="none"
        stroke="#fff"
        strokeWidth="7"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M222 145h104l44 44v153a12 12 0 0 1-12 12H222a12 12 0 0 1-12-12V157a12 12 0 0 1 12-12Z" />
        <path d="M326 145v44h44" />
        <path d="M240 210h49" />
        <path d="M240 235h102M240 260h102M240 285h102M240 310h102" />
      </g>
    </svg>
  );
}
