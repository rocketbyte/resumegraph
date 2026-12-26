import type { Reservation, RunRecord } from '@resumegraph/core';
import type { ApiDeps } from '../composition.js';
import { releaseReservation } from './release.js';

type Deps = Pick<ApiDeps, 'meter' | 'runStore' | 'reportFailure'>;

/** What paid for a letter, and how to give it back when none is written. */
export interface LetterReservation {
  release: () => Promise<void>;
}

/**
 * Reserve one cover letter (#183), or null when nothing covers it.
 *
 * The letter a credit includes is kept on the run it was bought with, so it is
 * claimed there first and handed to the meter, which decides what pays. A claim
 * the meter did not need — the plan's own letters are unlimited — goes straight
 * back, and so does one whose letter fails. `run` is absent for a letter from a
 * pasted posting, which has no resume.
 */
export async function reserveLetter(
  deps: Deps,
  owner: string,
  run?: Pick<RunRecord, 'run_id'>,
): Promise<LetterReservation | null> {
  const claimed = run
    ? await deps.runStore.claimIncludedLetter(run.run_id, owner)
    : false;
  const unclaim = async () => {
    if (!run || !claimed) return;
    try {
      await deps.runStore.returnIncludedLetter(run.run_id, owner);
    } catch (error) {
      await deps.reportFailure(error, {
        process: 'meter.release',
        step: 'included_letter',
        subjectId: run.run_id,
        ownerId: owner,
      });
    }
  };

  let reservation: Reservation | null;
  try {
    reservation = await deps.meter.reserve(owner, 'cover_letter', {
      letterIncluded: claimed,
    });
  } catch (error) {
    await unclaim();
    throw error;
  }
  if (reservation?.source !== 'included') await unclaim();
  if (!reservation) return null;

  const reserved = reservation;
  return {
    release: async () => {
      if (reserved.source === 'included') await unclaim();
      else await releaseReservation(deps, reserved, { ownerId: owner });
    },
  };
}
