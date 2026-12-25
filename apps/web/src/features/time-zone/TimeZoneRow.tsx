import { useEffect, useId, useMemo, useState, type KeyboardEvent } from 'react';
import { IconCheck, IconSearch, IconSelector } from '@tabler/icons-react';
import type { UpdateProfileRequest, UserProfile } from '@resumegraph/core';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { formatDate, m, useActiveZone } from '../../i18n/index.js';
import { SettingsRow } from '../../routes/SettingsSection.js';
import { knownZones, zoneCity } from '../interviews/rounds.js';
import { useChooseZone } from './useChooseZone.js';
import { offsetLabel, zoneMatches } from './zones.js';

/** Settings → Preferences: the account's time zone, searched by city or name. */
export function TimeZoneRow({
  profile,
  onSaveProfile,
}: {
  profile: UserProfile | null;
  onSaveProfile?: (input: UpdateProfileRequest) => Promise<UserProfile>;
}) {
  const zone = useActiveZone();
  const { choose, saving, failed } = useChooseZone(profile, onSaveProfile);

  /* The clock beside the zone keeps time while the page is open. */
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 15_000);
    return () => clearInterval(timer);
  }, []);

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [active, setActive] = useState(0);
  const listId = useId();
  const optionId = (i: number) => `${listId}-${i}`;
  const zones = useMemo(() => (open ? knownZones().sort() : []), [open]);
  const matches = zones.filter((z) => zoneMatches(z, query));

  useEffect(() => {
    if (!open) return;
    document
      .getElementById(`${listId}-${active}`)
      ?.scrollIntoView?.({ block: 'nearest' });
  }, [open, active, listId, matches.length]);

  const pick = (next: string) => {
    setOpen(false);
    if (next !== zone || !profile?.time_zone) void choose(next);
  };

  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const step = e.key === 'ArrowDown' ? 1 : -1;
      setActive((i) => Math.max(0, Math.min(matches.length - 1, i + step)));
    } else if (e.key === 'Enter' && matches[active]) {
      e.preventDefault();
      pick(matches[active]);
    }
  };

  const time = formatDate(now, { hour: 'numeric', minute: '2-digit' });

  return (
    <>
      <SettingsRow
        label={m.settings_time_zone()}
        detail={m.settings_time_zone_detail()}
      >
        <Popover
          open={open}
          onOpenChange={(next) => {
            setOpen(next);
            if (next) {
              setQuery('');
              setActive(Math.max(0, knownZones().sort().indexOf(zone)));
            }
          }}
        >
          <PopoverTrigger
            render={
              <Button
                variant="outline"
                disabled={!profile || !onSaveProfile || saving}
                className="h-auto max-w-full py-1.5"
              />
            }
          >
            <span className="grid justify-items-start text-start">
              <span className="font-medium">{zoneCity(zone)}</span>
              <span className="text-xs text-(--color-text-muted) tabular-nums">
                {m.settings_time_zone_now({
                  offset: offsetLabel(zone, now),
                  time,
                })}
              </span>
            </span>
            <IconSelector aria-hidden="true" />
          </PopoverTrigger>
          <PopoverContent
            align="end"
            className="w-80 max-w-[calc(100vw-2rem)] gap-0 overflow-hidden p-0"
          >
            <label className="flex items-center gap-2 border-b px-3 py-2">
              <IconSearch
                size={15}
                aria-hidden="true"
                className="shrink-0 text-(--color-text-muted)"
              />
              <input
                autoFocus
                type="search"
                role="combobox"
                aria-expanded
                aria-controls={listId}
                aria-activedescendant={
                  matches.length > 0 ? optionId(active) : undefined
                }
                aria-label={m.settings_time_zone_search()}
                placeholder={m.settings_time_zone_search()}
                className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setActive(0);
                }}
                onKeyDown={onKey}
              />
            </label>
            <div
              id={listId}
              role="listbox"
              aria-label={m.settings_time_zone()}
              className="max-h-72 overflow-y-auto overscroll-contain p-1"
            >
              {matches.map((z, i) => (
                <div
                  key={z}
                  id={optionId(i)}
                  role="option"
                  aria-selected={z === zone}
                  className={cn(
                    'flex cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-sm',
                    i === active && 'bg-(--color-surface-2)',
                  )}
                  onMouseEnter={() => setActive(i)}
                  onClick={() => pick(z)}
                >
                  <span className="grid min-w-0 flex-1">
                    <span className="truncate">{zoneCity(z)}</span>
                    <span className="truncate text-xs text-(--color-text-muted)">
                      {z}
                    </span>
                  </span>
                  <span className="shrink-0 text-xs text-(--color-text-muted) tabular-nums">
                    {offsetLabel(z, now)}
                  </span>
                  {z === zone && (
                    <IconCheck
                      size={15}
                      aria-hidden="true"
                      className="shrink-0"
                    />
                  )}
                </div>
              ))}
              {matches.length === 0 && (
                <p className="px-2 py-6 text-center text-sm text-(--color-text-muted)">
                  {m.settings_time_zone_none()}
                </p>
              )}
            </div>
          </PopoverContent>
        </Popover>
      </SettingsRow>
      {failed && (
        <p
          className="mr-auto text-(length:--text-sm) text-(--color-danger)"
          role="alert"
        >
          {m.settings_time_zone_unsaved()}
        </p>
      )}
    </>
  );
}
