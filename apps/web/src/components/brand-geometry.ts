/**
 * The 6a mark's geometry, shared by the logo (`BrandMark`) and the loader
 * (`Loader`), which animates the same drawing. Copied from
 * `apps/marketing/public/logo.svg`; `BrandMark.spec.tsx` holds the two equal.
 */
export const BRAND_VIEWBOX = '-6 8 352 352';

/** The sheet's outline: a gently bowed, rounded square, before its tilt. */
export const SHEET_PATH =
  'M-78,-160 Q0,-164 78,-160 C115.5564,-160 146,-129.5564 146,-92 Q150,0 146,92 C146,129.5564 115.5564,160 78,160 Q0,164 -78,160 C-115.5564,160 -146,129.5564 -146,92 Q-150,0 -146,-92 C-146,-129.5564 -115.5564,-160 -78,-160Z';

/** The sheet's calm −6° tilt about its centre. */
export const SHEET_TRANSFORM = 'translate(170 184) rotate(-6)';

/** The three lines of writing, longest first. */
export const BARS = [
  { x: 76, y: 104, width: 188, height: 33 },
  { x: 76, y: 165, width: 145, height: 33 },
  { x: 76, y: 226, width: 78, height: 33 },
] as const;

export const DOT = { cx: 197, cy: 242.5, r: 17, halo: 24 } as const;

/** The bars' blue, the same in both themes. */
export const BAR_GRADIENT = {
  x1: 76,
  y1: 104,
  x2: 200,
  y2: 250,
  stops: [
    { offset: '0', color: '#7190ff' },
    { offset: '.68', color: '#3446e0' },
    { offset: '1', color: '#3446e0' },
  ],
} as const;
