import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { planDetails, planRenews, type UsageView } from '@cvgs/core';
import { cx, useDismiss } from '../ui/index.js';
import { m } from '../i18n/index.js';

export interface PlanChipProps {
  usage: UsageView | null;
  /** The rail is collapsed: only the ring shows, and the details open beside it. */
  collapsed?: boolean;
}

/** A ring drawn from how much of the allowance is used. */
function UsageRing({ pct, tone }: { pct: number; tone?: 'low' | 'out' }) {
  const r = 8;
  const c = 2 * Math.PI * r;
  return (
    <svg
      className="plan-usage__ring"
      data-tone={tone}
      width="22"
      height="22"
      viewBox="0 0 22 22"
      aria-hidden="true"
    >
      <circle className="plan-usage__ring-track" cx="11" cy="11" r={r} />
      <circle
        className="plan-usage__ring-fill"
        cx="11"
        cy="11"
        r={r}
        strokeDasharray={c}
        strokeDashoffset={c * (1 - pct / 100)}
      />
    </svg>
  );
}

/**
 * The plan, as one quiet line at the foot of the rail: a ring, what is left,
 * and an Upgrade that is always one click away. The line opens the whole
 * account of it — the meter, bought resumes, when the allowance comes back —
 * so the rail stays calm and nothing is hidden more than one click deep.
 */
export function PlanChip({ usage, collapsed = false }: PlanChipProps) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();
  useDismiss(open, root, () => setOpen(false));

  if (!usage) {
    return (
      <div className="plan-usage plan-usage--pending" aria-hidden="true">
        <span className="plan-usage__summary">
          <UsageRing pct={0} />
          {!collapsed && (
            <span className="plan-usage__label">{m.plan_label()}</span>
          )}
        </span>
      </div>
    );
  }

  const used = Math.max(0, usage.limit - usage.remaining);
  const pct = usage.limit > 0 ? Math.min(100, (used / usage.limit) * 100) : 0;
  const out = usage.remaining <= 0;
  const low = usage.remaining <= 1;
  /*
   * Credits are spent only after the plan's allowance is gone, so somebody at
   * zero with credits in hand is NOT blocked — and the line is all the rail
   * shows. "0 of 3 left" and nothing else is how a paying customer comes to
   * believe they cannot use what they bought, so the line reports the balance
   * that is actually spendable.
   */
  const spendable = out && usage.credits > 0;
  const tone = spendable ? undefined : out ? 'out' : low ? 'low' : undefined;
  const summary = spendable
    ? m.plan_bought_left({ count: usage.credits })
    : m.plan_left_of({ remaining: usage.remaining, limit: usage.limit });
  const credits = usage.credits;
  const name = planDetails(usage.plan).name;
  const sentence = m.plan_left_sentence({
    remaining: usage.remaining,
    limit: usage.limit,
  });

  return (
    <div
      className={cx('plan-usage', collapsed && 'plan-usage--collapsed')}
      ref={root}
    >
      <div className="plan-usage__row">
        <button
          type="button"
          className="plan-usage__summary"
          aria-expanded={open}
          aria-controls={panelId}
          aria-label={m.plan_summary_label({ plan: name, sentence })}
          onClick={() => setOpen((o) => !o)}
        >
          <UsageRing pct={pct} tone={tone} />
          {!collapsed && (
            <span className="plan-usage__label">
              <strong>{name}</strong>
              <span
                className="plan-usage__count"
                data-out={(out && !spendable) || undefined}
              >
                {summary}
              </span>
            </span>
          )}
        </button>
        {/* Straight to the plans, on a page of its own: always one click away. */}
        {!collapsed && (
          <Link
            to="/upgrade"
            className="plan-usage__upgrade"
            data-urgent={(low && !spendable) || undefined}
          >
            {m.plan_upgrade()}
          </Link>
        )}
      </div>

      {open && (
        <div
          id={panelId}
          className="plan-usage__panel"
          role="dialog"
          aria-label={m.plan_your_plan()}
        >
          <p className="plan-usage__panel-head">
            <span className="plan-usage__panel-name">
              {m.plan_name({ plan: name })}
            </span>
            <span
              className="plan-usage__panel-count"
              data-out={out || undefined}
            >
              {m.plan_left_of({
                remaining: usage.remaining,
                limit: usage.limit,
              })}
            </span>
          </p>
          <div
            className="plan-usage__bar"
            role="meter"
            aria-valuenow={used}
            aria-valuemin={0}
            aria-valuemax={usage.limit}
            aria-label={sentence}
          >
            <span
              className="plan-usage__bar-fill"
              data-tone={tone}
              style={{ width: `${pct}%` }}
            />
          </div>
          {credits > 0 && (
            <p className="plan-usage__credits">
              <strong>{credits}</strong>
              {m.plan_bought_ready({ count: credits })}
            </p>
          )}
          <p className="plan-usage__note">
            {out
              ? credits > 0
                ? m.plan_bought_used_next()
                : planRenews(usage.plan)
                  ? m.plan_returns_next_month()
                  : m.plan_free_get_more()
              : planRenews(usage.plan)
                ? m.plan_refresh_monthly()
                : m.plan_free_keep()}
          </p>
          <Link
            to="/upgrade"
            className="ui-btn ui-btn--primary ui-btn--sm plan-usage__panel-cta"
            onClick={() => setOpen(false)}
          >
            {out ? m.plan_get_more() : m.plan_see_plans()}
          </Link>
        </div>
      )}
    </div>
  );
}
