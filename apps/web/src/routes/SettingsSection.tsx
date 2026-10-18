import type { ReactNode } from 'react';
import type { Icon as TablerIcon } from '@tabler/icons-react';
import { cn } from '@/lib/utils';

export interface SettingsSectionProps {
  /** The anchor the section list on the left scrolls to. */
  id?: string;
  icon?: TablerIcon;
  title: string;
  description?: ReactNode;
  tone?: 'danger';
  children: ReactNode;
}

export const SETTINGS_CARD =
  'grid gap-(--space-5) rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-5) shadow-(--shadow-sm)';

/* Rows separated by hairlines; a note between two rows keeps the line. */
export const SETTINGS_CARD_ROWS = cn(
  SETTINGS_CARD,
  'gap-0 py-(--space-2) *:data-[slot=settings-row]:py-(--space-4) *:data-[slot=settings-row]:not-first:border-t *:data-[slot=settings-row]:not-first:border-(--color-border)',
);

export const SETTINGS_CARD_DANGER = cn(
  SETTINGS_CARD,
  'border-[color-mix(in_srgb,var(--color-danger)_35%,var(--color-border))] bg-[color-mix(in_srgb,var(--color-danger)_4%,var(--color-surface))]',
);

/**
 * One topic of the settings page: an icon, a title and a line of context, then
 * its cards. Every section takes this shape, so the page reads as one list of
 * topics rather than a pile of differently-drawn cards.
 */
export function SettingsSection({
  id,
  icon: SectionIcon,
  title,
  description,
  tone,
  children,
}: SettingsSectionProps) {
  return (
    <section
      id={id}
      className="grid scroll-mt-(--space-5) gap-(--space-4)"
      aria-label={title}
    >
      <div className="flex items-start gap-(--space-3)">
        {SectionIcon && (
          <span
            className="grid size-9 flex-none place-items-center rounded-lg bg-(--color-accent-weak) text-(--color-accent)"
            aria-hidden="true"
          >
            <SectionIcon size={18} />
          </span>
        )}
        <div className="grid gap-[2px]">
          <h2
            className={cn(
              'text-(length:--text-lg) font-semibold tracking-(--tracking-snug)',
              tone === 'danger' && 'text-(--color-danger)',
            )}
          >
            {title}
          </h2>
          {description && (
            <p className="text-(length:--text-sm) leading-[1.55] text-pretty text-(--color-text-muted)">
              {description}
            </p>
          )}
        </div>
      </div>
      <div className="grid min-w-0 gap-(--space-4)">{children}</div>
    </section>
  );
}

/** A row inside a settings card: label and detail on the left, a control on the right. */
export function SettingsRow({
  label,
  detail,
  children,
}: {
  label: ReactNode;
  detail?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div
      data-slot="settings-row"
      className="flex flex-wrap items-center justify-between gap-(--space-4)"
    >
      <div className="grid min-w-0 gap-(--space-1)">
        <p className="text-(length:--text-sm) font-medium wrap-anywhere text-(--color-text)">
          {label}
        </p>
        {detail && (
          <p className="text-(length:--text-sm) text-(--color-text-muted)">
            {detail}
          </p>
        )}
      </div>
      {children && <div>{children}</div>}
    </div>
  );
}
