import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  IconArrowRight,
  IconCash,
  IconCopy,
  IconDiscount2,
  IconGift,
  IconShare3,
  IconTicket,
  IconUsers,
} from '@tabler/icons-react';
import {
  formatReferralCode,
  REFERRAL,
  type ReferralInvite,
  type ReferralOverview,
  type ReferralPersonStatus,
  type ReferralRow,
} from '@resumegraph/core';
import { toast } from 'sonner';
import { formatDate, m } from '../i18n/index.js';
import { formatMoney } from '../i18n/core-text.js';
import {
  createReferralClient,
  ReferralClaimError,
  type ReferralClient,
} from '../api/referral.js';
import { TooManyAttemptsError } from '../api/http.js';
import { claimRefusalText } from '../features/referral/claimRefusal.js';
import { percentText, topPercent } from '../features/referral/format.js';
import { initials } from '@/lib/initials';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { LoadingState } from '@/components/LoadingState';
import { PAGE, PAGE_HEAD, PAGE_LEDE, PAGE_TITLE } from '@/components/page';
import { cn } from '@/lib/utils';
import { EYEBROW, HEADING, TILE } from '../features/assessments/stage.js';

type State =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; overview: ReferralOverview };

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * The link a code is shared as: this app's own `/invite/CODE`, a page of its
 * own that names the member and the discount (`/r/` is a shared resume).
 */
const referralLink = (code: string): string =>
  `${window.location.origin}/invite/${code}`;

/** The biggest discount there is: what "up to" means everywhere here. */
const UP_TO = percentText(topPercent());

/**
 * The referral page (`referral-program`, #160): the member's shared code, how
 * many people use it, and the estimated earnings — what has been earned plus
 * what the renewals still due would earn. Every figure is the server's; the
 * page only lays it out.
 */
export function Referral({ client: injected }: { client?: ReferralClient }) {
  const [client] = useState(() => injected ?? createReferralClient());
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(() => {
    client
      .overview()
      .then((overview) => setState({ status: 'ready', overview }))
      .catch(() => setState({ status: 'failed' }));
  }, [client]);
  useEffect(load, [load]);

  return (
    <div data-slot="page" className={PAGE}>
      <header className={PAGE_HEAD}>
        <div>
          <h1 className={PAGE_TITLE}>{m.nav_referral()}</h1>
          <p className={PAGE_LEDE}>{m.ref_lede({ percent: UP_TO })}</p>
        </div>
      </header>
      {state.status === 'loading' && <LoadingState />}
      {state.status === 'failed' && (
        <Alert variant="destructive" className="flex items-center gap-3">
          <span className="flex-1">{m.ref_load_failed()}</span>
          <Button size="sm" variant="outline" onClick={load}>
            {m.ref_try_again()}
          </Button>
        </Alert>
      )}
      {state.status === 'ready' && (
        <Program overview={state.overview} client={client} onChange={load} />
      )}
    </div>
  );
}

function Program({
  overview,
  client,
  onChange,
}: {
  overview: ReferralOverview;
  client: ReferralClient;
  onChange: () => void;
}) {
  const { summary } = overview;
  return (
    <div className="@container flex flex-col gap-(--space-4)">
      {overview.invited && <InvitedBanner invite={overview.invited} />}
      {overview.code ? (
        <CodeCard code={overview.code} />
      ) : (
        <StartCard client={client} onCreated={onChange} />
      )}
      {(overview.code || summary.people.total > 0) && (
        <div className="grid gap-(--space-4) @min-[44rem]:grid-cols-2">
          <PeopleStat people={summary.people} />
          <EarningsStat earnings={summary.earnings} />
        </div>
      )}
      <div className="grid gap-(--space-4) @min-[60rem]:grid-cols-[minmax(0,1fr)_20rem] @min-[60rem]:items-start">
        <People rows={summary.rows} hasCode={overview.code !== null} />
        <div className="flex flex-col gap-(--space-4)">
          {overview.can_claim && (
            <EnterCode client={client} onClaimed={onChange} />
          )}
          <HowItWorks />
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------ the code --- */

function CodeCard({ code }: { code: NonNullable<ReferralOverview['code']> }) {
  const link = referralLink(code.code);
  const daysLeft = Math.max(
    0,
    Math.ceil((Date.parse(code.expires_at) - Date.now()) / DAY_MS),
  );
  const copy = (text: string, done: string) =>
    void navigator.clipboard
      ?.writeText(text)
      .then(() => toast.success(done))
      .catch(() => toast.error(m.ref_copy_failed()));

  return (
    <section
      aria-labelledby="ref-code-title"
      className="@container/code rounded-(--radius-2xl) border border-(--color-accent-line) bg-(image:--gradient-accent-soft) p-(--space-5) max-[700px]:p-(--space-4)"
    >
      <div className="flex flex-wrap items-start justify-between gap-(--space-4)">
        <div className="min-w-0">
          <p id="ref-code-title" className={EYEBROW}>
            {m.ref_code_eyebrow()}
          </p>
          <p
            className={cn(
              HEADING,
              'm-0 mt-(--space-1) font-mono text-(length:--text-3xl) tracking-[0.12em] text-(--color-accent-ink) @max-[24rem]/code:text-(length:--text-2xl)',
            )}
            aria-label={m.ref_code_label({ code: code.code })}
          >
            {formatReferralCode(code.code)}
          </p>
          <p className="m-0 mt-(--space-1) text-(length:--text-sm) text-(--color-accent-ink-soft)">
            {m.ref_code_valid({
              date: formatDate(code.expires_at, { dateStyle: 'long' }),
              days: daysLeft,
            })}
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          className="bg-(--color-surface)"
          onClick={() => copy(code.code, m.ref_code_copied())}
        >
          <IconCopy />
          {m.ref_copy_code()}
        </Button>
      </div>
      <div className="mt-(--space-4) flex gap-(--space-2) max-[480px]:flex-col">
        <Input
          readOnly
          value={link}
          aria-label={m.ref_link_label()}
          className="bg-(--color-surface)"
          onFocus={(e) => e.currentTarget.select()}
        />
        <Button onClick={() => copy(link, m.ref_link_copied())}>
          <IconShare3 />
          {m.ref_copy_link()}
        </Button>
      </div>
    </section>
  );
}

function StartCard({
  client,
  onCreated,
}: {
  client: ReferralClient;
  onCreated: () => void;
}) {
  const [busy, setBusy] = useState(false);
  async function create() {
    setBusy(true);
    try {
      await client.createCode();
      onCreated();
    } catch {
      toast.error(m.ref_create_failed());
      setBusy(false);
    }
  }
  return (
    <section className="flex flex-wrap items-center gap-(--space-4) rounded-(--radius-2xl) border border-(--color-accent-line) bg-(image:--gradient-accent-soft) p-(--space-5) max-[700px]:p-(--space-4)">
      <span className="grid size-12 shrink-0 place-items-center rounded-(--radius-lg) bg-(--color-surface) text-(--color-accent-ink)">
        <IconGift className="size-6" stroke={1.75} />
      </span>
      <div className="min-w-0 flex-[1_1_16rem]">
        <h2 className={cn(HEADING, 'm-0 text-(length:--text-lg)')}>
          {m.ref_start_title()}
        </h2>
        <p className="m-0 mt-0.5 text-(length:--text-sm) text-pretty text-(--color-accent-ink-soft)">
          {m.ref_start_text({
            discount: UP_TO,
            rate: REFERRAL.rates.monthly,
            days: REFERRAL.code_valid_days,
          })}
        </p>
      </div>
      <Button loading={busy} onClick={() => void create()}>
        {m.ref_start_cta()}
        <IconArrowRight />
      </Button>
    </section>
  );
}

function InvitedBanner({ invite }: { invite: ReferralInvite }) {
  return (
    <Alert className="flex flex-wrap items-center gap-(--space-3)">
      <IconDiscount2 className="size-5 text-(--color-accent)" />
      <span className="min-w-0 flex-1">
        {m.ref_invited_banner({
          percent: percentText(topPercent(invite.offers)),
          date: formatDate(invite.until, { dateStyle: 'long' }),
        })}
      </span>
      <Link to="/upgrade" className={buttonVariants({ size: 'sm' })}>
        {m.ref_see_plans()}
      </Link>
    </Alert>
  );
}

/* ------------------------------------------------------------- the stats --- */

const STAT =
  'flex flex-col gap-(--space-2) rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-5) max-[700px]:p-(--space-4)';
const STAT_ICON = cn(TILE, 'grid size-9 place-items-center');
const STAT_FIGURE = cn(
  HEADING,
  'm-0 text-(length:--text-3xl) leading-none tabular-nums',
);

function PeopleStat({
  people,
}: {
  people: ReferralOverview['summary']['people'];
}) {
  return (
    <section aria-labelledby="ref-people-stat" className={STAT}>
      <div className="flex items-center gap-(--space-2)">
        <span className={STAT_ICON}>
          <IconUsers className="size-5" stroke={1.75} />
        </span>
        <h2
          id="ref-people-stat"
          className="m-0 text-(length:--text-sm) font-semibold text-(--color-text-muted)"
        >
          {m.ref_people_title()}
        </h2>
      </div>
      <p className={STAT_FIGURE}>{people.total}</p>
      <p className="m-0 text-(length:--text-sm) text-(--color-text-muted)">
        {m.ref_people_breakdown({
          paying: people.paying,
          free: people.free,
          ended: people.ended,
        })}
      </p>
    </section>
  );
}

function EarningsStat({
  earnings,
}: {
  earnings: ReferralOverview['summary']['earnings'];
}) {
  const money = (cents: number) => formatMoney(cents, earnings.currency);
  const parts: [string, number][] = [
    [m.ref_pending(), earnings.pending_cents],
    [m.ref_payable(), earnings.payable_cents],
    [m.ref_paid(), earnings.paid_cents],
  ];
  return (
    <section aria-labelledby="ref-earnings-stat" className={STAT}>
      <div className="flex items-center gap-(--space-2)">
        <span className={STAT_ICON}>
          <IconCash className="size-5" stroke={1.75} />
        </span>
        <h2
          id="ref-earnings-stat"
          className="m-0 text-(length:--text-sm) font-semibold text-(--color-text-muted)"
        >
          {m.ref_earnings_title()}
        </h2>
      </div>
      <p className={STAT_FIGURE}>{money(earnings.estimated_cents)}</p>
      <p className="m-0 text-(length:--text-sm) text-(--color-text-muted)">
        {m.ref_earnings_breakdown({
          earned: money(earnings.earned_cents),
          expected: money(earnings.expected_cents),
        })}
      </p>
      <dl className="m-0 mt-(--space-1) grid grid-cols-3 gap-(--space-2) border-t border-(--color-border) pt-(--space-3)">
        {parts.map(([label, cents]) => (
          <div key={label} className="min-w-0">
            <dt className="text-(length:--text-xs) text-(--color-text-muted)">
              {label}
            </dt>
            <dd className="m-0 text-(length:--text-sm) font-semibold tabular-nums">
              {money(cents)}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/* ------------------------------------------------------------ the people --- */

const STATUS_LABEL: Record<ReferralPersonStatus, () => string> = {
  paying: m.ref_status_paying,
  free: m.ref_status_free,
  ended: m.ref_status_ended,
};

const STATUS_VARIANT: Record<
  ReferralPersonStatus,
  'success' | 'secondary' | 'outline'
> = {
  paying: 'success',
  free: 'secondary',
  ended: 'outline',
};

function People({ rows, hasCode }: { rows: ReferralRow[]; hasCode: boolean }) {
  return (
    <section
      aria-labelledby="ref-people-title"
      className="min-w-0 rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-4)"
    >
      <h2
        id="ref-people-title"
        className={cn(HEADING, 'm-0 mb-(--space-3) text-(length:--text-base)')}
      >
        {m.ref_list_title()}
      </h2>
      {rows.length === 0 ? (
        <p className="m-0 rounded-(--radius-lg) border border-dashed border-(--color-border-hover) px-(--space-4) py-(--space-6) text-center text-(length:--text-sm) text-pretty text-(--color-text-muted)">
          {hasCode ? m.ref_list_empty() : m.ref_list_empty_no_code()}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col divide-y divide-(--color-border) p-0">
          {rows.map((row, index) => {
            const name = row.name ?? m.ref_member();
            return (
              <li
                key={`${row.joined_at}-${index}`}
                className="flex items-center gap-(--space-3) py-(--space-3) first:pt-0 last:pb-0"
              >
                <span
                  aria-hidden
                  className={cn(
                    TILE,
                    'grid size-9 shrink-0 place-items-center text-(length:--text-xs) font-bold',
                  )}
                >
                  {row.name ? (
                    initials(row.name)
                  ) : (
                    <IconTicket className="size-4" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="m-0 truncate text-(length:--text-sm) font-semibold">
                    {name}
                  </p>
                  <p className="m-0 text-(length:--text-xs) text-(--color-text-muted)">
                    {m.ref_joined({
                      date: formatDate(row.joined_at, { dateStyle: 'medium' }),
                    })}
                  </p>
                </div>
                <Badge variant={STATUS_VARIANT[row.status]}>
                  {STATUS_LABEL[row.status]()}
                </Badge>
                <span className="w-20 shrink-0 text-right text-(length:--text-sm) font-semibold tabular-nums">
                  {row.earned_cents > 0 ? formatMoney(row.earned_cents) : '—'}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

/* ---------------------------------------------------------- side column --- */

function EnterCode({
  client,
  onClaimed,
}: {
  client: ReferralClient;
  onClaimed: () => void;
}) {
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!value.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const { invited } = await client.claim(value);
      toast.success(
        m.ref_claimed({
          percent: percentText(topPercent(invited?.offers)),
        }),
      );
      onClaimed();
    } catch (err) {
      setError(
        err instanceof ReferralClaimError
          ? claimRefusalText(err.code)
          : err instanceof TooManyAttemptsError
            ? m.ref_err_too_many()
            : m.ref_err_failed(),
      );
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void submit(e)}
      className="rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-4)"
    >
      <label
        htmlFor="ref-enter-code"
        className={cn(HEADING, 'm-0 block text-(length:--text-base)')}
      >
        {m.ref_enter_title()}
      </label>
      <p className="m-0 mt-0.5 text-(length:--text-sm) text-(--color-text-muted)">
        {m.ref_enter_text({ percent: UP_TO })}
      </p>
      <div className="mt-(--space-3) flex gap-(--space-2)">
        <Input
          id="ref-enter-code"
          value={value}
          autoComplete="off"
          spellCheck={false}
          placeholder="XXXX-XXXX"
          className="font-mono uppercase"
          aria-invalid={error !== null}
          aria-describedby={error ? 'ref-enter-error' : undefined}
          onChange={(e) => setValue(e.target.value)}
        />
        <Button type="submit" loading={busy}>
          {m.ref_enter_cta()}
        </Button>
      </div>
      {error && (
        <p
          id="ref-enter-error"
          role="alert"
          className="m-0 mt-(--space-2) text-(length:--text-sm) text-(--color-danger)"
        >
          {error}
        </p>
      )}
    </form>
  );
}

function HowItWorks() {
  const steps = [
    {
      icon: IconShare3,
      title: m.ref_how_share_title(),
      text: m.ref_how_share_text({ days: REFERRAL.code_valid_days }),
    },
    {
      icon: IconDiscount2,
      title: m.ref_how_save_title({ percent: UP_TO }),
      text: m.ref_how_save_text({
        full: REFERRAL.full_discount_days,
        days: REFERRAL.purchase_within_days,
      }),
    },
    {
      icon: IconCash,
      title: m.ref_how_earn_title({ rate: REFERRAL.rates.monthly }),
      text: m.ref_how_earn_text({
        monthly: REFERRAL.rates.monthly,
        longer: REFERRAL.rates.longer,
        credits: REFERRAL.rates.credits,
        months: REFERRAL.commission_months,
      }),
    },
  ];
  return (
    <section
      aria-labelledby="ref-how-title"
      className="rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-4)"
    >
      <h2
        id="ref-how-title"
        className={cn(HEADING, 'm-0 text-(length:--text-base)')}
      >
        {m.ref_how_title()}
      </h2>
      <ol className="m-0 mt-(--space-3) flex list-none flex-col gap-(--space-3) p-0">
        {steps.map(({ icon: Icon, title, text }) => (
          <li key={title} className="flex gap-(--space-3)">
            <span
              className={cn(TILE, 'grid size-8 shrink-0 place-items-center')}
            >
              <Icon className="size-4" stroke={1.75} />
            </span>
            <div className="min-w-0">
              <p className="m-0 text-(length:--text-sm) font-semibold">
                {title}
              </p>
              <p className="m-0 text-(length:--text-xs) text-pretty text-(--color-text-muted)">
                {text}
              </p>
            </div>
          </li>
        ))}
      </ol>
      <p className="m-0 mt-(--space-3) border-t border-(--color-border) pt-(--space-3) text-(length:--text-xs) text-pretty text-(--color-text-muted)">
        {m.ref_terms({
          hold: REFERRAL.hold_days,
          minimum: formatMoney(REFERRAL.minimum_payout_cents),
        })}
      </p>
    </section>
  );
}
