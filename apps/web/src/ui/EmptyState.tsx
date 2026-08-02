import type { ReactNode } from 'react';
import { cx } from './cx.js';
import { Icon, type IconName } from './Icon.js';

export interface EmptyStateProps {
  icon: IconName;
  title: string;
  /** One or two short sentences. Longer than that belongs on a real page. */
  children: ReactNode;
  /** The single thing to do next. */
  action?: ReactNode;
  /** A quiet aside under the action — never a second instruction. */
  footnote?: ReactNode;
  /** `h1` when the empty state IS the page, `h2` when it sits inside one. */
  as?: 'h1' | 'h2';
  className?: string;
}

/**
 * A section with nothing in it yet.
 *
 * One component so that "nothing here yet" looks and reads the same everywhere,
 * and so the copy has a shape to fit rather than a blank canvas to sprawl into.
 * The earlier version of this on the documents route grew a lede, three
 * explained steps and a tinted footnote — accurate, and far more than someone
 * with an empty screen will read.
 *
 * So the shape is deliberately tight: an icon, a short title, **one or two
 * sentences**, one action, and at most a quiet footnote. Anything that needs
 * more than that is not an empty state, it is a page.
 *
 * It fills the height it is given and centres in it, because a small card
 * stranded at the top of an otherwise blank screen reads as something that
 * failed to load.
 */
export function EmptyState({
  icon,
  title,
  children,
  action,
  footnote,
  as: Title = 'h2',
  className,
}: EmptyStateProps) {
  return (
    <div className={cx('ui-empty', className)}>
      <div className="ui-empty__inner">
        <span className="ui-empty__icon" aria-hidden="true">
          <Icon name={icon} size={28} />
        </span>
        <Title className="ui-empty__title">{title}</Title>
        <p className="ui-empty__body">{children}</p>
        {action && <div className="ui-empty__action">{action}</div>}
        {footnote && <p className="ui-empty__footnote">{footnote}</p>}
      </div>
    </div>
  );
}
