import { useEffect, useState } from 'react';
import { themeController, type ThemePref } from './theme.js';

const OPTIONS: { value: ThemePref; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'system', label: 'System' },
  { value: 'dark', label: 'Dark' },
];

/** Segmented Light/System/Dark control bound to the theme controller. */
export function ThemeToggle() {
  const [pref, setPref] = useState<ThemePref>(() => themeController.get());

  // Keep in sync if the preference changes elsewhere (e.g. Preferences screen).
  useEffect(() => themeController.subscribe(() => setPref(themeController.get())), []);

  return (
    <div
      className="ui-theme-toggle"
      role="group"
      aria-label="Color theme"
    >
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          className="ui-theme-toggle__opt"
          aria-pressed={pref === o.value}
          onClick={() => themeController.set(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
