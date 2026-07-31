import { formatPrice } from '@cvgs/core';
import { Badge, Button, cx, Icon } from '../../ui/index.js';

export interface PlanCardProps {
  /** Heading — the plan or product name. */
  name: string;
  /** One line on who this suits. Positioning, never a capability claim. */
  tagline?: string;
  price_cents: number;
  currency: string;
  /**
   * What the price buys per period (`month`) or `null` for a single charge.
   * The distinction a pricing surface must never let a buyer miss.
   */
  cadence: string | null;
  includes: readonly string[];
  /** Emphasized card: flag, accent border, filled action, star markers. */
  featured?: boolean;
  /** The caller already holds this — shown as current, offering no purchase. */
  current?: boolean;
  /**
   * Replaces the action for an entry that exists but cannot be bought — the
   * free tier, which is the absence of a subscription rather than a $0 one.
   */
  note?: string;
  /** A checkout is being started for this entry. */
  busy?: boolean;
  /** Any checkout is in flight, so every other action waits. */
  disabled?: boolean;
  onChoose?: () => void;
}

/**
 * One catalog entry, presented for a decision.
 *
 * Pure presentation: it is given an entry and told whether it is the current
 * one, never asked to work that out. Both this and the marketing site's
 * build-time renderer emit the same class names over the same catalog fields —
 * see `design.md` decision 8 for why the markup is duplicated rather than
 * shared.
 */
export function PlanCard({
  name,
  tagline,
  price_cents,
  currency,
  cadence,
  includes,
  featured = false,
  current = false,
  note,
  busy = false,
  disabled = false,
  onChoose,
}: PlanCardProps) {
  const oneOff = cadence === null;

  return (
    <article
      className={cx(
        'plan',
        featured && 'plan--featured',
        oneOff && 'plan--oneoff',
      )}
    >
      {featured && <span className="plan__flag">Most popular</span>}
      {oneOff && (
        <span className="plan__flag plan__flag--oneoff">No subscription</span>
      )}

      <div className="plan__head">
        <h3 className="plan__name">{name}</h3>
        {tagline && <p className="plan__tagline">{tagline}</p>}
      </div>

      <p className="plan__price">
        <span className="plan__amount">
          {formatPrice(price_cents, currency)}
        </span>
        {/* The same slot says "/ month" or "one-time", so the two kinds of
            charge are compared in the same place rather than inferred. */}
        <span className="plan__cadence">
          {oneOff ? 'one-time' : `/ ${cadence}`}
        </span>
      </p>

      <ul className="plan__includes">
        {includes.map((item) => (
          <li key={item}>
            <Icon name={featured ? 'sparkle' : 'check'} size={18} />
            {item}
          </li>
        ))}
      </ul>

      {current ? (
        <Badge tone="accent" className="plan__current">
          Current plan
        </Badge>
      ) : note ? (
        <p className="plan__note muted">{note}</p>
      ) : (
        <Button
          className="plan__cta"
          variant={featured ? 'primary' : 'secondary'}
          loading={busy}
          disabled={disabled && !busy}
          onClick={onChoose}
        >
          {oneOff ? `Buy ${name.toLowerCase()}` : `Choose ${name}`}
        </Button>
      )}
    </article>
  );
}
