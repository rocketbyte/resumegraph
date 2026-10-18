import { useId } from 'react';
import {
  BARS,
  BAR_GRADIENT,
  BRAND_VIEWBOX,
  DOT,
  SHEET_PATH,
  SHEET_TRANSFORM,
} from './brand-geometry.js';
import { cn } from '@/lib/utils';
import './brand-mark.css';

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
 * the `--bm-*` colours in `brand-mark.css`. The bars' blue is the same in both.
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
      viewBox={BRAND_VIEWBOX}
      className={cn('brand-mark', className)}
      {...(label
        ? { role: 'img', 'aria-label': label }
        : { 'aria-hidden': true, focusable: false })}
    >
      <BrandMarkArt id={id} />
    </svg>
  );
}

/**
 * The drawing itself, for a host that brings its own `<svg>`. Class names on
 * each part are what the loader animates.
 */
function BrandMarkArt({ id }: { id: string }) {
  return (
    <>
      <defs>
        <linearGradient id={`${id}-sheet`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" className="brand-mark__sheet-from" />
          <stop offset="1" className="brand-mark__sheet-to" />
        </linearGradient>
        <linearGradient
          id={`${id}-bar`}
          gradientUnits="userSpaceOnUse"
          x1={BAR_GRADIENT.x1}
          y1={BAR_GRADIENT.y1}
          x2={BAR_GRADIENT.x2}
          y2={BAR_GRADIENT.y2}
        >
          {BAR_GRADIENT.stops.map((stop) => (
            <stop
              key={stop.offset}
              offset={stop.offset}
              stopColor={stop.color}
            />
          ))}
        </linearGradient>
        <filter id={`${id}-blur`} x="-1" y="-1" width="3" height="3">
          <feGaussianBlur stdDeviation="9" />
        </filter>
      </defs>
      <path
        className="brand-mark__sheet"
        transform={SHEET_TRANSFORM}
        fill={`url(#${id}-sheet)`}
        strokeWidth="2.5"
        d={SHEET_PATH}
      />
      <g fill={`url(#${id}-bar)`}>
        {BARS.map((bar, i) => (
          <rect
            key={i}
            className={`brand-mark__bar brand-mark__bar--${i + 1}`}
            x={bar.x}
            y={bar.y}
            width={bar.width}
            height={bar.height}
            rx={bar.height / 2}
          />
        ))}
      </g>
      <circle
        className="brand-mark__halo"
        cx={DOT.cx}
        cy={DOT.cy}
        r={DOT.halo}
        filter={`url(#${id}-blur)`}
      />
      <circle className="brand-mark__dot" cx={DOT.cx} cy={DOT.cy} r={DOT.r} />
    </>
  );
}
