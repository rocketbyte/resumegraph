/** Injectable time source, so use-cases don't call `Date.now()` globally. */
export interface Clock {
  now(): Date;
}
