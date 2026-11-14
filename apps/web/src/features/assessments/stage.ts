/**
 * The full-screen ground the assessment pages stand on (#146): no rail, like
 * `/upgrade`, so the test has the reader's whole attention.
 */
export const STAGE =
  'min-h-dvh overflow-y-auto bg-ground px-(--space-5) pt-(--space-5) pb-(--space-8) text-(--color-text) max-[700px]:px-(--space-4) max-[700px]:pt-(--space-4)';

/*
 * One colour family and one type scale across the assessment screens: a small
 * fact sits on the accent's tint in its ink, and every heading is Plus Jakarta Sans at the
 * same weight.
 */
export const TILE =
  'rounded-(--radius-lg) bg-(--color-accent-weak) text-(--color-accent-ink)';
export const EYEBROW =
  'm-0 text-(length:--text-xs) font-bold tracking-(--tracking-caps) text-(--color-accent) uppercase';
export const HEADING = 'font-heading font-extrabold tracking-(--tracking-snug)';
export const TRACK = 'rounded-full bg-(--color-accent-track)';
