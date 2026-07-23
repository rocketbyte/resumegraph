import { z } from 'zod';

/**
 * A user account record. Created on first authenticated access. `email` is
 * personal data.
 *
 * @pii carries the user's email.
 */
export const UserProfileSchema = z.object({
  uid: z.string().min(1),
  /** @pii */
  email: z.string().optional(),
  created_at: z.string(),
});
export type UserProfile = z.infer<typeof UserProfileSchema>;
