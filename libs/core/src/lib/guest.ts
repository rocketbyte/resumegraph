import { z } from 'zod';

/**
 * Guests: a visitor working before they have an account
 * (`guest-try-before-signup`, #117).
 *
 * A guest is a Firebase anonymous account. These are the limits the server
 * holds them to — the app may show them, but never decides them.
 */
export const GUEST_LIMITS = {
  /** Tailored resumes a guest may make in their account's lifetime. */
  tailored_resumes: 1,
  /** Blank resumes a guest may start. */
  blank_resumes: 3,
  /** Days a guest's work is kept unless they create an account. */
  session_days: 7,
  /** The most documents a claim moves into an existing account. */
  claim_documents: 20,
  /** How old a guest token may be when it is presented to a claim. */
  claim_token_max_age_seconds: 60 * 60,
} as const;

/** The sign-in provider Firebase stamps on an anonymous account's token. */
export const GUEST_SIGN_IN_PROVIDER = 'anonymous';

/**
 * The name a resume starts with when none is on file — always so for a guest,
 * and for an account that never gave one. Shown at the top of the page, where
 * it is the first thing edited; the document is never refused for lacking it.
 */
export function placeholderResumeName(locale?: string): string {
  return locale === 'es' ? 'Tu Nombre' : 'Your Name';
}

/**
 * `POST /guest/claim` — move a guest's documents into the caller's account.
 *
 * The guest's own ID token is the proof of possession: short-lived, signed by
 * the identity provider, and revoked once the claim deletes the guest.
 */
export const GuestClaimRequestSchema = z.object({
  guest_token: z.string().min(1).max(4096),
});
export type GuestClaimRequest = z.infer<typeof GuestClaimRequestSchema>;

/** `POST /guest/claim` response: how many documents moved. */
export const GuestClaimResponseSchema = z.object({
  moved: z.number().int().nonnegative(),
});
export type GuestClaimResponse = z.infer<typeof GuestClaimResponseSchema>;
