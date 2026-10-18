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
      className={cn('settings__section', tone && `settings__section--${tone}`)}
      aria-label={title}
    >
      <div className="settings__intro">
        {SectionIcon && (
          <span className="settings__icon" aria-hidden="true">
            <SectionIcon size={18} />
          </span>
        )}
        <div className="settings__intro-text">
          <h2 className="settings__title">{title}</h2>
          {description && <p className="settings__desc">{description}</p>}
        </div>
      </div>
      <div className="settings__body">{children}</div>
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
    <div className="settings__row">
      <div className="settings__row-text">
        <p className="settings__row-label">{label}</p>
        {detail && <p className="settings__row-detail">{detail}</p>}
      </div>
      {children && <div className="settings__row-control">{children}</div>}
    </div>
  );
}
