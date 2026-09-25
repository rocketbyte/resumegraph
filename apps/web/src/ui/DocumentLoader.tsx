import type { CSSProperties } from 'react';
import { cx } from './cx.js';
import { m } from '../i18n/index.js';

export interface DocumentLoaderProps {
  /** Accessible label; visually hidden, exactly as `Spinner` does it. */
  label?: string;
  /** CSS size (e.g. "5rem"). */
  size?: string;
  /**
   * Drop the status role and the hidden label, leaving pure decoration.
   *
   * For the places where the SURROUNDING panel already announces what is
   * happening — the tailoring flow wraps this in an `aria-live` region with a
   * caption. Without it a screen reader is told twice: once "Loading", once
   * "Analyzing the posting against your resume…". The second is the useful one.
   */
  decorative?: boolean;
  className?: string;
}

/**
 * A resume on its way, drawn rather than spun.
 *
 * A spinner says "something is happening". This says **what** is happening: the
 * page draws itself, then nudges, which is the document the candidate asked for
 * arriving. It is used where the thing being waited on IS a resume — opening one
 * in the editor, or in the saved view — and nowhere else. A loading indicator
 * that illustrates the wrong noun is worse than a neutral one.
 *
 * **Inline, not an `img`.** Chrome renders SVG-as-image frozen at time zero, so
 * a file referenced by URL shows a still frame and never animates — verified
 * with both a CSS-animation and a SMIL probe. Inlining is what makes it move,
 * and it costs one component rather than a network request.
 *
 * Colours are tokens, not the literals from the source illustration: this sits
 * on `--color-surface` in both themes, and a hard-coded near-black ink would
 * disappear against a dark background.
 *
 * Accessibility mirrors `Spinner` exactly — a `role="status"` wrapper with a
 * visually-hidden label, and the drawing marked `aria-hidden`. A screen reader
 * is told what is happening; it is not read a picture. Where the surrounding
 * panel already announces, pass `decorative` and this contributes nothing.
 */
export function DocumentLoader({
  label = m.common_loading(),
  size = '5.5rem',
  decorative,
  className,
}: DocumentLoaderProps) {
  return (
    <span
      role={decorative ? undefined : 'status'}
      className={cx('ui-docload', className)}
      style={{ '--doc-size': size } as CSSProperties}
    >
      <svg
        className="ui-docload__art"
        viewBox="0 0 120 120"
        aria-hidden="true"
        focusable="false"
      >
        <g className="ui-docload__g">
          {/* Accent strokes. Left hangs low, right rides high — measured off
              the source illustration, not mirrored, because the asymmetry is
              what reads as hand-drawn. */}
          <path className="ui-docload__accent" d="M25.5 47 Q24 70 25 94" />
          <path className="ui-docload__accent" d="M97.5 13 Q99 38 98 63" />
          <path className="ui-docload__accent" d="M29.5 102 Q46 104 62 102.5" />

          {/* The sheet, then its dog-ear. Filled first so the outline draws
              over a solid page. */}
          <path
            className="ui-docload__page ui-docload__f2"
            d="M32 14 H81 L92 25 V94 H32 Z"
          />
          <path
            className="ui-docload__fold ui-docload__f3"
            d="M81 14 L92 25 H81 Z"
          />

          <path
            className="ui-docload__ink ui-docload__d1"
            pathLength="1"
            d="M32.5 14.5 H80.5 L91.5 25.5 V93.5 H32 Z"
          />
          <path
            className="ui-docload__ink ui-docload__d3"
            pathLength="1"
            d="M81 14.5 V25 H91.5"
          />

          {/* "CV", two hand strokes. */}
          <path
            className="ui-docload__ink ui-docload__d4"
            pathLength="1"
            d="M56 38 Q47 34.5 45.5 45 Q44.5 55.5 55.5 53"
          />
          <path
            className="ui-docload__ink ui-docload__d5"
            pathLength="1"
            d="M60 36 L66.5 54 L73 36.5"
          />

          {/* Ruled lines. */}
          <path
            className="ui-docload__ink ui-docload__rule ui-docload__d6"
            pathLength="1"
            d="M42 66 H79"
          />
          <path
            className="ui-docload__ink ui-docload__rule ui-docload__d7"
            pathLength="1"
            d="M42 74 H79"
          />
          <path
            className="ui-docload__ink ui-docload__rule ui-docload__d7"
            pathLength="1"
            d="M42 82 H67"
          />
        </g>
      </svg>
      {!decorative && <span className="ui-visually-hidden">{label}</span>}
    </span>
  );
}
