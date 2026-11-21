import type { ReactNode } from 'react';
import { IconGift, IconTicketOff } from '@tabler/icons-react';
import { formatReferralCode, type ReferralPreview } from '@resumegraph/core';
import { m } from '../../i18n/index.js';
import { cn } from '@/lib/utils';
import { EYEBROW, HEADING } from '../assessments/stage.js';
import { offerLabel, percentText, topPercent } from './format.js';

const CARD =
  'mx-auto flex w-full max-w-2xl flex-col gap-(--space-4) rounded-(--radius-2xl) border p-(--space-6) max-[700px]:p-(--space-5)';

/**
 * What an invite link shows (#160): who shared it, and the discount on a first
 * payment for each thing that can be bought. It sells; it does not explain the
 * program's mechanics — the plans page shows the exact price the account will
 * pay. The same card signed out (with a way to sign up) and signed in;
 * `children` are the actions.
 */
export function InviteCard({
  preview,
  children,
}: {
  preview: ReferralPreview;
  children?: ReactNode;
}) {
  if (!preview.live) {
    return (
      <InviteNotice
        title={m.ref_invite_expired_title()}
        text={
          preview.referrer
            ? m.ref_invite_expired_by({ name: preview.referrer })
            : m.ref_invite_expired_anon()
        }
      >
        {children}
      </InviteNotice>
    );
  }

  return (
    <section
      aria-labelledby="invite-title"
      className={cn(
        CARD,
        'border-(--color-accent-line) bg-(image:--gradient-accent-soft)',
      )}
    >
      <div className="flex flex-col items-center gap-(--space-2) text-center">
        <span className="grid size-14 place-items-center rounded-full bg-(--color-surface) text-(--color-accent-ink) shadow-(--shadow-sm)">
          <IconGift className="size-7" stroke={1.6} />
        </span>
        <p className={EYEBROW}>{m.ref_invite_eyebrow()}</p>
        <h1
          id="invite-title"
          className={cn(HEADING, 'm-0 text-(length:--text-2xl) text-balance')}
        >
          {preview.referrer
            ? m.ref_invite_by({ name: preview.referrer })
            : m.ref_invite_anon()}
        </h1>
        <p className="m-0 max-w-[44ch] text-(length:--text-base) text-pretty text-(--color-accent-ink-soft)">
          {m.ref_invite_lede({
            percent: percentText(topPercent(preview.offers)),
          })}
        </p>
        <p className="m-0 rounded-(--radius-full) border border-dashed border-(--color-accent-line) bg-(--color-surface) px-(--space-4) py-(--space-1) font-mono text-(length:--text-sm) font-semibold tracking-[0.12em] text-(--color-accent-ink)">
          {m.ref_invite_code({ code: formatReferralCode(preview.code) })}
        </p>
      </div>

      {preview.offers.length > 0 && <DiscountList preview={preview} />}

      {children && (
        <div className="flex flex-col items-center gap-(--space-2)">
          {children}
        </div>
      )}
    </section>
  );
}

/** What each thing costs less on the first payment: the selling, no fine print. */
function DiscountList({ preview }: { preview: ReferralPreview }) {
  return (
    <ul
      aria-label={m.ref_invite_table()}
      className="m-0 list-none divide-y divide-(--color-border) overflow-hidden rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-0 text-(length:--text-sm) shadow-(--shadow-sm)"
    >
      {preview.offers.map((offer) => (
        <li
          key={offer.key}
          className="flex items-center justify-between gap-(--space-3) px-(--space-4) py-(--space-3)"
        >
          <span className="font-medium">{offerLabel(offer)}</span>
          <span className="font-heading text-(length:--text-lg) font-bold text-(--color-accent-ink) tabular-nums">
            {m.ref_invite_off({ percent: percentText(offer.percent) })}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** An invite that cannot be used: expired, unknown, or failed to load. */
export function InviteNotice({
  title,
  text,
  children,
}: {
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <section
      aria-labelledby="invite-title"
      className={cn(
        CARD,
        'items-center border-(--color-border) bg-(--color-surface) text-center',
      )}
    >
      <span className="grid size-14 place-items-center rounded-full bg-(--color-surface-2) text-(--color-text-muted)">
        <IconTicketOff className="size-7" stroke={1.6} />
      </span>
      <h1
        id="invite-title"
        className={cn(HEADING, 'm-0 text-(length:--text-2xl) text-balance')}
      >
        {title}
      </h1>
      <p className="m-0 max-w-[44ch] text-(length:--text-sm) text-pretty text-(--color-text-muted)">
        {text}
      </p>
      {children && (
        <div className="flex flex-wrap justify-center gap-(--space-2)">
          {children}
        </div>
      )}
    </section>
  );
}
