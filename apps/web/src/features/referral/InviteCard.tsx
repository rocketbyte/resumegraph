import type { ReactNode } from 'react';
import { IconGift, IconTicketOff } from '@tabler/icons-react';
import { REFERRAL, type ReferralPreview } from '@resumegraph/core';
import { formatDate, m } from '../../i18n/index.js';
import { cn } from '@/lib/utils';
import { EYEBROW, HEADING } from '../assessments/stage.js';
import { offerLabel, percentText, topPercent } from './format.js';

const CARD =
  'mx-auto flex w-full max-w-2xl flex-col gap-(--space-4) rounded-(--radius-2xl) border p-(--space-6) max-[700px]:p-(--space-5)';

/**
 * What an invite link shows (#160): who shared it, and the discount on a first
 * payment for each thing that can be bought — full for the first 30 days after
 * the code is applied, half until day 60. The same card signed out (with a way
 * to sign up) and signed in (with "Apply code"); `children` are the actions.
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
      </div>

      {preview.offers.length > 0 && <DiscountTable preview={preview} />}

      <p className="m-0 text-center text-(length:--text-xs) text-pretty text-(--color-accent-ink-soft)">
        {m.ref_invite_how()}{' '}
        {m.ref_invite_valid({
          date: formatDate(preview.expires_at, { dateStyle: 'long' }),
        })}
      </p>

      {children && (
        <div className="flex flex-col items-center gap-(--space-2)">
          {children}
        </div>
      )}
    </section>
  );
}

function DiscountTable({ preview }: { preview: ReferralPreview }) {
  const head =
    'px-(--space-4) py-(--space-2) text-(length:--text-xs) font-semibold text-(--color-text-muted)';
  const cell = 'px-(--space-4) py-(--space-3)';
  return (
    <div className="overflow-hidden rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) shadow-(--shadow-sm)">
      <table className="w-full border-collapse text-(length:--text-sm)">
        <caption className="sr-only">{m.ref_invite_table()}</caption>
        <thead className="bg-(--color-surface-2)">
          <tr>
            <th scope="col" className={cn(head, 'text-start')}>
              {m.ref_invite_col_item()}
            </th>
            <th scope="col" className={cn(head, 'text-end')}>
              {m.ref_invite_col_full({ days: REFERRAL.full_discount_days })}
            </th>
            <th scope="col" className={cn(head, 'text-end')}>
              {m.ref_invite_col_half({
                from: REFERRAL.full_discount_days + 1,
                to: REFERRAL.purchase_within_days,
              })}
            </th>
          </tr>
        </thead>
        <tbody>
          {preview.offers.map((offer) => (
            <tr
              key={offer.key}
              className="border-t border-(--color-border) first:border-t-0"
            >
              <th scope="row" className={cn(cell, 'text-start font-medium')}>
                {offerLabel(offer)}
              </th>
              <td
                className={cn(
                  cell,
                  'text-end font-heading text-(length:--text-lg) font-bold text-(--color-accent-ink) tabular-nums',
                )}
              >
                −{percentText(offer.percent)}
              </td>
              <td
                className={cn(
                  cell,
                  'text-end text-(--color-text-muted) tabular-nums',
                )}
              >
                −{percentText(offer.percent / 2)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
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
