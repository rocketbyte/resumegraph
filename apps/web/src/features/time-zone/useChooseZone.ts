import { useRef, useState } from 'react';
import {
  ownerTimeZone,
  type UpdateProfileRequest,
  type UserProfile,
} from '@resumegraph/core';
import { activeZone, setActiveZone } from '../../i18n/index.js';

/**
 * Choosing the account's zone: applied at once, saved to the account, and put
 * back to the saved one if the save fails.
 */
export function useChooseZone(
  profile: UserProfile | null,
  onSaveProfile?: (input: UpdateProfileRequest) => Promise<UserProfile>,
) {
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle');
  /* Read after the save settles, when the profile may have moved on. */
  const saved = useRef('');
  saved.current = ownerTimeZone(profile);

  async function choose(zone: string) {
    if (!onSaveProfile) return;
    setState('saving');
    setActiveZone(zone);
    try {
      await onSaveProfile({ time_zone: zone });
      setState('idle');
    } catch {
      if (activeZone() === zone) setActiveZone(saved.current);
      setState('failed');
    }
  }

  return { choose, saving: state === 'saving', failed: state === 'failed' };
}
