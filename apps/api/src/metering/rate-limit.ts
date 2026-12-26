import { RateLimitedError, type RateLimiter } from '@resumegraph/core';

/** The window a moment falls in, aligned to the epoch so every instance agrees. */
export function windowOf(
  nowMs: number,
  windowSeconds: number,
): { start: number; resetsInSeconds: number } {
  const size = windowSeconds * 1000;
  const start = Math.floor(nowMs / size) * size;
  return {
    start,
    resetsInSeconds: Math.max(1, Math.ceil((start + size - nowMs) / 1000)),
  };
}

/**
 * Work that costs real money but is not counted down by an allowance on every
 * plan: extraction and rendering are billed compute, a rewrite re-runs a model
 * call on an allowance spent once, at analysis, and a letter, a translation, a
 * profile addition or an assessment has no monthly limit on Pro (#183).
 */
export type RateLimitedWork =
  | 'extract'
  | 'source_add'
  | 'cover_letter'
  | 'translate'
  | 'export'
  | 'rewrite'
  | 'rewrite_again'
  | 'data_export'
  | 'extension_token'
  | 'assessment_prepare'
  | 'assessment_start'
  | 'assessment_grade'
  | 'assessment_take'
  | 'referral_claim'
  | 'coupon_redeem'
  | 'calendar_connect'
  | 'calendar_sync';

const HOUR = 3600;
const DAY = 24 * HOUR;

/**
 * Per account. Generous for a person — a few imports, a few rewrites, an export
 * after every edit — and far below what abuse needs.
 *
 * `day` is what stops a script from abusing work a plan calls unlimited, far
 * above what a person does. It is private: the figures live here and in the
 * environment only, never in `libs/core` (which ships to the browser), a
 * response or any copy. No route that calls a model is without either an
 * allowance or a daily limit. Making a resume has the allowance alone: 300 a
 * month may be used at any pace.
 */
const DEFAULT_LIMITS: Record<RateLimitedWork, { hour?: number; day?: number }> =
  {
    extract: { hour: 30 },
    source_add: { hour: 20, day: 25 },
    // More, because resumes have no daily limit and each may need a letter.
    cover_letter: { hour: 20, day: 40 },
    // Only a translation that calls the model; a saved language is free.
    translate: { hour: 20, day: 25 },
    export: { hour: 120 },
    rewrite: { hour: 20 },
    // Every writing after a resume's first, a retry included: the first is what
    // the allowance paid for, and must never stand in the way of the 300.
    rewrite_again: { day: 25 },
    // Reads every document the account has; a person needs one, not dozens.
    data_export: { hour: 5 },
    // Connecting the browser extension: a handful a day is normal use.
    extension_token: { hour: 20 },
    // A topic's wait asks every few seconds; 60 covers it and several topics (#146).
    assessment_prepare: { hour: 60 },
    // Asking for a paper, which may have questions written and draws nothing.
    // Waiting for one is not asking again; collecting it once written is, so a
    // new topic takes two, and the day's ten assessments fit with room to spare.
    assessment_start: { day: 25 },
    // Every request to grade, a resent one included; grading is the costlier call.
    assessment_grade: { hour: 30 },
    // A new attempt sent to be graded. Resending a scored one is not another.
    assessment_take: { day: 10 },
    // Entering a referral code: one is normal, a few typos fine, guessing noise (#160).
    referral_claim: { hour: 20 },
    // Coupons are hand-delivered: one entry, maybe a typo (#164).
    coupon_redeem: { hour: 10 },
    // Connecting a Google calendar: once, with a few false starts (#177).
    calendar_connect: { hour: 20 },
    // Opening the app syncs at most every five minutes; the rest is the button.
    calendar_sync: { hour: 60 },
  };

/** The limit in force: `CVGS_LIMIT_EXPORT_PER_HOUR`, or the default. */
function limitFor(
  work: RateLimitedWork,
  window: 'hour' | 'day',
): number | undefined {
  const fallback = DEFAULT_LIMITS[work][window];
  if (fallback === undefined) return undefined;
  const name = `CVGS_LIMIT_${work}_PER_${window}`.toUpperCase();
  const configured = Number(process.env[name]);
  return Number.isInteger(configured) && configured > 0 ? configured : fallback;
}

/** Throws `RateLimitedError` when the account is over its limit for `work`. */
export type RateLimit = (uid: string, work: RateLimitedWork) => Promise<void>;

/**
 * The check routes call once they know who is asking.
 *
 * The hour is checked first, so a request it refuses does not use up the day's.
 *
 * **Fails open.** A counter that cannot be read is reported and the request
 * proceeds: refusing every upload because the limiter is down would turn a
 * protective measure into an outage, and the function's instance cap still
 * bounds the worst case.
 */
export function makeRateLimit(
  limiter: RateLimiter,
  onLimiterError: (error: unknown) => void,
): RateLimit {
  async function check(key: string, limit: number | undefined, window: number) {
    if (limit === undefined) return;
    let decision;
    try {
      decision = await limiter.hit(key, limit, window);
    } catch (error) {
      onLimiterError(error);
      return;
    }
    if (!decision.allowed) {
      throw new RateLimitedError(decision.retryAfterSeconds);
    }
  }
  return async (uid, work) => {
    await check(`${uid}:${work}`, limitFor(work, 'hour'), HOUR);
    /* Its own key: at midnight both windows start at the same moment. */
    await check(`${uid}:${work}:day`, limitFor(work, 'day'), DAY);
  };
}
