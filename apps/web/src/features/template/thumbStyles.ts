import { cn } from '@/lib/utils';

/*
 * A template's miniature: a white page at Letter's proportions, drawn in a few
 * shared inks. Each `*Thumb.tsx` draws its template's shape inside it.
 */
const PAGE =
  'flex aspect-[8.5/11] flex-col overflow-hidden bg-white [--t-accent:#a84026] [--t-charcoal:#383838] [--t-cobalt:#1f58bc] [--t-faint:#d0d0d0] [--t-grey:#9a9a9a] [--t-ink:#2c2c2c] [--t-navy:#26314a]';

export const THUMB = PAGE;

/** A page split into side-by-side panels rather than stacked bands. */
export const THUMB_PANELLED = cn(PAGE, 'flex-row gap-0');
