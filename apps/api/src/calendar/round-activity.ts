import { randomUUID } from 'node:crypto';
import type {
  ActivityRecord,
  ApplicationRecord,
  ApplicationStore,
  InterviewRound,
} from '@resumegraph/core';

export type RoundEvent =
  | 'interview_scheduled'
  | 'interview_rescheduled'
  | 'interview_completed'
  | 'interview_cancelled';

/**
 * One entry on the log of the round's application; the application's version
 * is untouched. Null when the round has none, or it is gone.
 */
export async function logRoundEvent(
  applications: ApplicationStore,
  owner: string,
  round: InterviewRound,
  kind: RoundEvent,
): Promise<ApplicationRecord | null> {
  if (!round.application_id) return null;
  return applications.mutate(owner, round.application_id, (current) => {
    const at = new Date().toISOString();
    const entry: ActivityRecord = {
      id: randomUUID(),
      owner_id: owner,
      application_id: current.id,
      at,
      kind,
      round_id: round.id,
      interview_kind: round.kind,
    };
    return { next: { ...current, updated_at: at }, put: [entry] };
  });
}
