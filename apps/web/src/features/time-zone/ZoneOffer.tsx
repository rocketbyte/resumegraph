import {
  isValidTimeZone,
  type UpdateProfileRequest,
  type UserProfile,
} from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import { deviceZone, m, useActiveZone } from '../../i18n/index.js';
import { zoneCity } from '../interviews/rounds.js';
import { useChooseZone } from './useChooseZone.js';
import { offsetMinutes, zoneName } from './zones.js';

/**
 * Offered once, to an owner who has never chosen a zone, on a device whose
 * clock differs from the account's. Either answer saves a zone, so it is not
 * asked again on any device.
 */
export function ZoneOffer({
  profile,
  onSaveProfile,
}: {
  profile: UserProfile;
  onSaveProfile: (input: UpdateProfileRequest) => Promise<UserProfile>;
}) {
  const zone = useActiveZone();
  const device = deviceZone();
  const { choose, saving, failed } = useChooseZone(profile, onSaveProfile);

  if (
    !isValidTimeZone(device) ||
    offsetMinutes(device) === offsetMinutes(zone)
  ) {
    return null;
  }
  const city = zoneCity(device);
  const current = zoneName(zone);
  return (
    <section
      aria-label={m.zone_offer_title({ city })}
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4 text-sm"
    >
      <div className="grid min-w-0 gap-1">
        <p className="font-semibold">{m.zone_offer_title({ city })}</p>
        <p className="text-(--color-text-muted)">
          {m.zone_offer_body({ city, name: current })}
        </p>
        {failed && (
          <p role="alert" className="text-(--color-danger)">
            {m.settings_time_zone_unsaved()}
          </p>
        )}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button size="sm" disabled={saving} onClick={() => void choose(device)}>
          {m.zone_offer_use({ city })}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={saving}
          onClick={() => void choose(zone)}
        >
          {m.zone_offer_keep({ name: current })}
        </Button>
      </div>
    </section>
  );
}
