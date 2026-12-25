import {
  DATA_INVENTORY,
  PERSONAL_DATA_EXPORT_FORMAT,
  toActivityEntry,
  toApplicationView,
  toInterviewRoundView,
  toReminderView,
  toSuggestionView,
  type ApplicationRecord,
  type ApplicationStore,
  type InterviewRound,
  type CoverLetterView,
  type DataStore,
  type PersonalDataExport,
  type RunRecord,
} from '@resumegraph/core';
import type { ApiDeps } from '../composition.js';

type ExportDeps = Pick<
  ApiDeps,
  | 'profileStore'
  | 'runStore'
  | 'coverLetterStore'
  | 'applicationStore'
  | 'interviewRoundStore'
  | 'reminderStore'
  | 'careerProfileStore'
  | 'subscriptionStore'
  | 'purchaseStore'
  | 'resumeVersionStore'
  | 'sharedResumeStore'
  | 'assessmentResultStore'
  | 'calendarConnectionStore'
  | 'calendarSuggestionStore'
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

/** Every page of a listing — an export reads all of it. */
async function allPages<T>(
  read: (cursor?: string) => Promise<{ items: T[]; next_cursor?: string }>,
): Promise<T[]> {
  const items: T[] = [];
  let cursor: string | undefined;
  do {
    const page = await read(cursor);
    items.push(...page.items);
    cursor = page.next_cursor;
  } while (cursor);
  return items;
}

/** Each application, archived or not, with its whole activity log and its rounds. */
async function exportApplications(
  store: ApplicationStore,
  allRounds: InterviewRound[],
  uid: string,
) {
  const limit = 200;
  const records: ApplicationRecord[] = [
    ...(await allPages((cursor) =>
      store.list(uid, { archived: false, limit, cursor }),
    )),
    ...(await allPages((cursor) =>
      store.list(uid, { archived: true, limit, cursor }),
    )),
  ];
  return Promise.all(
    records.map(async (record) => ({
      ...toApplicationView(record),
      activity: (
        await allPages((cursor) =>
          store.listActivity(uid, record.id, { limit, cursor }),
        )
      ).map(toActivityEntry),
      interviews: allRounds
        .filter((r) => r.application_id === record.id)
        .map(toInterviewRoundView),
    })),
  );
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
  const rounds = await deps.interviewRoundStore.listAllForOwner(uid);
  const [
    runs,
    letters,
    versions,
    applications,
    reminders,
    shares,
    scores,
    calendar,
    calendarSuggestions,
  ] = await Promise.all([
    Promise.all(summaries.map((s) => deps.runStore.get(s.run_id, uid))),
    Promise.all(
      letterSummaries.map((s) => deps.coverLetterStore.getById(uid, s.id)),
    ),
    Promise.all(
      summaries.map((s) => deps.resumeVersionStore.listFull(s.run_id, uid)),
    ),
    exportApplications(deps.applicationStore, rounds, uid),
    deps.reminderStore.listAllForOwner(uid),
    deps.sharedResumeStore.listByOwner(uid),
    deps.assessmentResultStore.listByOwner(uid),
    deps.calendarConnectionStore.get(uid),
    deps.calendarSuggestionStore.listAllForOwner(uid),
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
    applications,
    interviews_without_application: rounds
      .filter((r) => !r.application_id)
      .map(toInterviewRoundView),
    /* Field by field: the record also holds the sealed credential. */
    google_calendar:
      calendar && calendar.state !== 'pending'
        ? {
            calendar_name: calendar.calendar_name ?? '',
            state: calendar.state,
            ...(calendar.connected_at && {
              connected_at: calendar.connected_at,
            }),
            ...(calendar.last_synced_at && {
              last_synced_at: calendar.last_synced_at,
            }),
          }
        : null,
    calendar_suggestions: calendarSuggestions.map(toSuggestionView),
    reminders: reminders.map(toReminderView),
    resume_versions: versions.flat().map((v) => ({
      run_id: v.run_id,
      language: v.language,
      resume: v.resume,
      updated_at: v.updated_at,
    })),
    shared_resumes: shares.map(({ owner_id: _owner, ...share }) => share),
    assessment_results: scores.map(({ owner_id: _owner, ...score }) => score),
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
