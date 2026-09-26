import {
  DATA_INVENTORY,
  PERSONAL_DATA_EXPORT_FORMAT,
  type CoverLetterView,
  type DataStore,
  type PersonalDataExport,
  type RunRecord,
} from '@cvgs/core';
import type { RunsDeps } from '../composition.js';

type ExportDeps = Pick<
  RunsDeps,
  | 'profileStore'
  | 'runStore'
  | 'coverLetterStore'
  | 'careerProfileStore'
  | 'subscriptionStore'
  | 'purchaseStore'
  | 'resumeVersionStore'
> & { readUsage: (uid: string) => Promise<PersonalDataExport['usage']> };

function kept(store: DataStore): string {
  const r = store.retention;
  switch (r.kind) {
    case 'until_deleted':
      return 'Until you delete it, or delete your account.';
    case 'ttl':
      return r.hours % 24 === 0
        ? `Deleted automatically after ${r.hours / 24} days.`
        : `Deleted automatically after ${r.hours} hours.`;
    case 'legal_hold':
      return `Kept for ${r.years} years after your account is deleted, as the law requires.`;
    case 'not_retained':
      return 'Not kept.';
  }
}

/**
 * Everything held about one account, as the owner's copy (`personal-data-export`,
 * #28). Built from the same owner-scoped reads the API serves, so it cannot
 * contain another account's record. Provider references stay server-side, as
 * they do in every purchase view.
 */
export async function buildPersonalDataExport(
  deps: ExportDeps,
  uid: string,
  now: Date = new Date(),
): Promise<PersonalDataExport> {
  const [account, summaries, letterSummaries, career, subscription, purchases] =
    await Promise.all([
      deps.profileStore.get(uid),
      deps.runStore.listByOwner(uid),
      deps.coverLetterStore.listByOwner(uid),
      deps.careerProfileStore.get(uid),
      deps.subscriptionStore.get(uid),
      deps.purchaseStore.listByOwner(uid),
    ]);
  const [runs, letters, versions] = await Promise.all([
    Promise.all(summaries.map((s) => deps.runStore.get(s.run_id, uid))),
    Promise.all(
      letterSummaries.map((s) => deps.coverLetterStore.getById(uid, s.id)),
    ),
    Promise.all(
      summaries.map((s) => deps.resumeVersionStore.listFull(s.run_id, uid)),
    ),
  ]);

  return {
    format: PERSONAL_DATA_EXPORT_FORMAT,
    generated_at: now.toISOString(),
    account,
    runs: runs
      .filter((r): r is RunRecord => r !== null)
      .map((r) => ({ ...r }) as PersonalDataExport['runs'][number]),
    cover_letters: letters.filter((l): l is CoverLetterView => l !== null),
    career_profile: career,
    resume_versions: versions.flat().map((v) => ({
      run_id: v.run_id,
      language: v.language,
      resume: v.resume,
      updated_at: v.updated_at,
    })),
    usage: await deps.readUsage(uid),
    subscription: subscription && {
      plan: subscription.plan,
      status: subscription.status,
      ...(subscription.term && { term: subscription.term }),
      ...(subscription.current_period_end && {
        current_period_end: subscription.current_period_end,
      }),
      cancel_at_period_end: subscription.cancel_at_period_end,
      updated_at: subscription.updated_at,
    },
    purchases,
    retention: DATA_INVENTORY.map((store) => ({
      store: store.store,
      holds: store.holds,
      kept: kept(store),
    })),
  };
}
