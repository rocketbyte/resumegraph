import type { ReactNode } from 'react';
import { cx } from './cx.js';
import { Icon } from './Icon.js';

export type ChatAuthor = 'coach' | 'candidate';

export interface ChatBubbleProps {
  author: ChatAuthor;
  /**
   * Who is speaking, as text. Rendered visibly for the coach (the design shows
   * the question counter there) and visually hidden for the candidate — either
   * way it reaches assistive tech, because alignment and color are not
   * information a screen reader can perceive.
   */
  label: string;
  /** Optional secondary line under the label, e.g. the requirement being probed. */
  meta?: string;
  children: ReactNode;
  className?: string;
}

/** One message in the interview transcript. */
export function ChatBubble({
  author,
  label,
  meta,
  children,
  className,
}: ChatBubbleProps) {
  return (
    <div className={cx('ui-chat', `ui-chat--${author}`, className)}>
      <span className="ui-chat__avatar" aria-hidden="true">
        <Icon name={author === 'coach' ? 'sparkle' : 'person'} size={16} />
      </span>
      <div className="ui-chat__body">
        {author === 'coach' ? (
          <p className="ui-chat__label">
            {label}
            {meta && <span className="ui-chat__meta">{meta}</span>}
          </p>
        ) : (
          <span className="ui-visually-hidden">{label}</span>
        )}
        <div className="ui-chat__text">{children}</div>
      </div>
    </div>
  );
}
