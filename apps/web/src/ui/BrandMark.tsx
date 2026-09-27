import { useId } from 'react';
import { cx } from './cx.js';

/** The sheet's outline: a gently bowed, rounded square, before its tilt. */
const SHEET =
  'M-78,-160 Q0,-164 78,-160 C115.5564,-160 146,-129.5564 146,-92 Q150,0 146,92 C146,129.5564 115.5564,160 78,160 Q0,164 -78,160 C-115.5564,160 -146,129.5564 -146,92 Q-150,0 -146,-92 C-146,-129.5564 -115.5564,-160 -78,-160Z';

/**
 * The product's logo (6a, "Refined") — the same one the landing page shows.
 *
 * The geometry is `apps/marketing/public/logo.svg` verbatim. That file is the
 * canonical asset: the favicons, `logo.png`, the home-screen icon and the share
 * images are all cut from it, and `BrandMark.spec.tsx` fails if the two drift
 * apart. It is copied rather than imported because `scope:web` and
 * `scope:marketing` cannot depend on each other and the token library
 * (`scope:design`) is CSS-only, so there is no shared home for it that the
 * workspace's boundaries allow.
 *
 * The sheet and the dot follow the theme — a pale sheet in light, a charcoal
 * sheet with a white dot in dark, the two versions the design draws — through
 * the `--bm-*` colours in `primitives.css`. The bars' blue is the same in both.
 * Ids are made per instance, because the rail and the sign-in panel can both be
 * on screen and two marks sharing a gradient id paint with one another's.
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
  const id = `brand-${useId().replace(/[^\w-]/g, '')}`;
  return (
    <svg
      viewBox="-6 8 352 352"
      className={cx('brand-mark', className)}
      {...(label
        ? { role: 'img', 'aria-label': label }
        : { 'aria-hidden': true, focusable: false })}
    >
      <defs>
        <linearGradient id={`${id}-sheet`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="brand-mark__sheet-from" />
          <stop offset="1" className="brand-mark__sheet-to" />
        </linearGradient>
        <linearGradient
          id={`${id}-bar`}
          gradientUnits="userSpaceOnUse"
          x1="76"
          y1="104"
          x2="200"
          y2="250"
        >
          <stop offset="0" stopColor="#7190ff" />
          <stop offset=".68" stopColor="#3446e0" />
          <stop offset="1" stopColor="#3446e0" />
        </linearGradient>
        <filter id={`${id}-blur`} x="-1" y="-1" width="3" height="3">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <path
        className="brand-mark__sheet"
        transform="translate(170 184) rotate(-6)"
        fill={`url(#${id}-sheet)`}
        strokeWidth="2.5"
        d={SHEET}
      />
      <g fill={`url(#${id}-bar)`}>
        <rect x="76" y="104" width="188" height="33" rx="16.5" />
        <rect x="76" y="165" width="145" height="33" rx="16.5" />
        <rect x="76" y="226" width="78" height="33" rx="16.5" />
      </g>
      <circle
        className="brand-mark__halo"
        cx="197"
        cy="242.5"
        r="24"
        filter={`url(#${id}-blur)`}
      />
      <circle className="brand-mark__dot" cx="197" cy="242.5" r="17" />
    </svg>
  );
}
