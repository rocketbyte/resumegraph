import { useId, type CSSProperties } from 'react';
import { BrandMarkArt } from './BrandMark.js';
import { BRAND_VIEWBOX } from './brand-geometry.js';
import { m } from '../i18n/index.js';
import { cn } from '@/lib/utils';

/**
 * What the wait is for, drawn with the logo.
 *
 * - `writing` (7a): the lines write themselves onto the sheet, then the dot
 *   lands. For waits that end in a document: a page loading, a resume being
 *   written.
 * - `thinking` (7b): the lines shimmer and the dot breathes. For the model at
 *   work: reading a posting, finding the gaps, translating.
 * - `pulse` (7c): the whole mark breathes. The small one, for a button or a
 *   line of text.
 */
export type LoaderVariant = 'writing' | 'thinking' | 'pulse';

/**
 * `xs` follows the text it sits in (buttons, inline status); the rest are fixed
 * steps from a small inline mark to the page-sized one.
 */
export type LoaderSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const SIZES: Record<LoaderSize, string> = {
  xs: '1.25em',
  sm: '1.5rem',
  md: '2.5rem',
  lg: '3.5rem',
  xl: '6.5rem',
};

export interface LoaderProps {
  variant?: LoaderVariant;
  size?: LoaderSize;
  /** What is being waited for, announced to screen readers. */
  label?: string;
  /**
   * Draw only. For a host that is already the live region and announces its
   * own caption, so a screen reader does not hear "Loading" first.
   */
  decorative?: boolean;
  className?: string;
}

export function Loader({
  variant = 'writing',
  size = 'md',
  label = m.common_loading(),
  decorative,
  className,
}: LoaderProps) {
  const id = `loader-${useId().replace(/[^\w-]/g, '')}`;
  return (
    <span
      role={decorative ? undefined : 'status'}
      className={cn('ui-loader', `ui-loader--${variant}`, className)}
      style={{ '--loader-size': SIZES[size] } as CSSProperties}
    >
      <svg
        className="ui-loader__art"
        viewBox={BRAND_VIEWBOX}
        aria-hidden="true"
        focusable="false"
      >
        <g className="ui-loader__mark">
          <BrandMarkArt id={id} />
        </g>
      </svg>
      {!decorative && <span className="ui-visually-hidden">{label}</span>}
    </span>
  );
}
