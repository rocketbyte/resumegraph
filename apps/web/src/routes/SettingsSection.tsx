import type { ReactNode } from 'react';
import { cx } from '../ui/index.js';

export interface SettingsSectionProps {
  title: string;
  description?: ReactNode;
  tone?: 'danger';
  children: ReactNode;
}

/**
 * One band of the settings page: what the section is on the left, its controls
 * on the right, a hairline above. Every section takes this shape, so the page
 * reads as one list of topics rather than a pile of differently-drawn cards.
 */
export function SettingsSection({
  title,
  description,
  tone,
  children,
}: SettingsSectionProps) {
  return (
    <section
      className={cx('settings__section', tone && `settings__section--${tone}`)}
      aria-label={title}
    >
      <div className="settings__intro">
        <h2 className="settings__title">{title}</h2>
        {description && <p className="settings__desc">{description}</p>}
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
