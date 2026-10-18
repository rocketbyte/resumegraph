import { useEffect, useState } from 'react';
import { themeController, type ThemePref } from '@/lib/theme';
import { m } from '../i18n/index.js';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group';

const OPTIONS: { value: ThemePref; label: () => string }[] = [
  { value: 'light', label: m.theme_light },
  { value: 'system', label: m.theme_system },
  { value: 'dark', label: m.theme_dark },
];

/** Segmented Light/System/Dark control bound to the theme controller. */
export function ThemeToggle() {
  const [pref, setPref] = useState<ThemePref>(() => themeController.get());

  // Keep in sync if the preference changes elsewhere (e.g. Preferences screen).
  useEffect(
    () => themeController.subscribe(() => setPref(themeController.get())),
    [],
  );

  return (
    <ToggleGroup
      variant="outline"
      spacing={0}
      aria-label={m.theme_group()}
      value={[pref]}
      onValueChange={(next) => {
        if (next[0]) themeController.set(next[0] as ThemePref);
      }}
    >
      {OPTIONS.map((o) => (
        <ToggleGroupItem key={o.value} value={o.value}>
          {o.label()}
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  );
}
