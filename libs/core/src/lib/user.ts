import { z } from 'zod';
import { LocaleSchema } from '@resumekit/schema';
import { isValidTimeZone } from './time-zone.js';

/** Longest display name accepted. A cap, not a validation of what names look like. */
export const MAX_NAME_LENGTH = 60;

/** The zone of an owner who has not chosen one: AST, UTC−4 all year. */
export const DEFAULT_TIME_ZONE = 'America/Santo_Domingo';

/*
 * An IANA name the platform can format. Offsets such as "+05:00", which newer
 * runtimes also accept, are not names and do not follow daylight saving.
 */
const TimeZoneSchema = z
  .string()
  .refine((zone) => isValidTimeZone(zone) && !/^[+-]/.test(zone));

/**
 * A user account record. Created on first authenticated access. `email` and the
 * display names are personal data.
 *
 * The names are optional forever: an account signed in with Google has an email
 * long before it has a name the user typed, and nothing may require one.
 *
 * @pii carries the user's email and the name they gave.
 */
export const UserProfileSchema = z.object({
  uid: z.string().min(1),
  /** @pii */
  email: z.string().optional(),
  /** @pii */
  first_name: z.string().max(MAX_NAME_LENGTH).optional(),
  /** @pii */
  last_name: z.string().max(MAX_NAME_LENGTH).optional(),
  /** The app language the owner chose. Absent means never chosen. */
  locale: LocaleSchema.optional(),
  /** The IANA zone the owner chose. Absent means never chosen. */
  time_zone: TimeZoneSchema.optional(),
  /** Applications a week the owner aims for (#128); absent means no goal. */
  weekly_application_goal: z.number().int().min(1).max(100).optional(),
  /**
   * When the Get started checklist closed (#170): finished or closed by the
   * owner. Server-owned; absent means it is still open.
   */
  get_started_closed_at: z.iso.datetime().optional(),
  created_at: z.string(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;

/** The zone every time is shown in for this owner. */
export function ownerTimeZone(
  profile: Pick<UserProfile, 'time_zone'> | null,
): string {
  return profile?.time_zone ?? DEFAULT_TIME_ZONE;
}

/**
 * `PATCH /me` request. The display names, the app language, the time zone and
 * the weekly goal, and nothing else: `uid`, `email`, and
 * `created_at` are server-owned, so `.strict()` rejects a client that sends them
 * rather than silently dropping the field and returning a profile that does not
 * match what was asked for.
 *
 * Values are trimmed, and an empty string is allowed — it means "clear this
 * name", which the route applies as removal rather than storing `''`.
 *
 * @pii the names are personal data.
 */
export const UpdateProfileRequestSchema = z
  .object({
    first_name: z.string().trim().max(MAX_NAME_LENGTH).optional(),
    last_name: z.string().trim().max(MAX_NAME_LENGTH).optional(),
    /** The app language. Absent leaves it unchanged. */
    locale: LocaleSchema.optional(),
    /** The owner's time zone. Absent leaves it unchanged. */
    time_zone: TimeZoneSchema.optional(),
    /** A weekly application goal; `null` clears it. */
    weekly_application_goal: z
      .number()
      .int()
      .min(1)
      .max(100)
      .nullable()
      .optional(),
  })
  .strict();
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

/**
 * The name to address the user by: what they typed, else the email local-part,
 * else a neutral label. Shared so the sidebar, the account menu, and any letter
 * greeting agree on one answer.
 */
export function profileDisplayName(
  profile: Pick<UserProfile, 'first_name' | 'last_name' | 'email'> | null,
  /** What to call an account with neither a name nor an email, in the reader's language. */
  fallback = 'Your account',
): string {
  const typed = [profile?.first_name, profile?.last_name]
    .map((part) => part?.trim())
    .filter(Boolean)
    .join(' ');
  if (typed) return typed;

  const local = profile?.email?.split('@')[0]?.trim();
  if (!local) return fallback;
  return local
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}
