import { useState } from 'react';
import type {
  ConflictResolution,
  MergeConflict,
  MergeProposal,
} from '@resumegraph/core';
import { m, rich } from '../../i18n/index.js';
import { IconBulb, IconCheck, IconFileText } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { Spinner } from '@/components/ui/spinner';
import { GlassPanel } from '@/components/GlassPanel';
import { cn } from '@/lib/utils';

const FIELD_LABEL: Record<MergeConflict['field'], () => string> = {
  company: m.merge_field_company,
  title: m.merge_field_title,
  start: m.merge_field_start,
  end: m.merge_field_end,
  name: m.merge_field_name,
  email: m.merge_field_email,
  phone: m.merge_field_phone,
  location: m.merge_field_location,
};

const key = (c: MergeConflict) => `${c.existing}:${c.field}`;

export interface MergeReviewProps {
  proposal: MergeProposal;
  busy?: boolean;
  onApply: (resolutions: ConflictResolution[]) => void;
  onDiscard: () => void;
}

/**
 * What folding this source in would do, before it does it.
 *
 * The review step is one more thing between "add my resume" and a finished
 * record, and that cost is accepted deliberately: the alternative is a career
 * record silently edited by a model. So the common case is designed to be
 * cheap — a merge with no conflicts is one glance and one button — and the
 * expensive case is the one that deserves attention.
 */
export function MergeReview({
  proposal,
  busy,
  onApply,
  onDiscard,
}: MergeReviewProps) {
  const [choices, setChoices] = useState<
    Record<string, 'existing' | 'incoming'>
  >({});

  const { summary, conflicts } = proposal;
  const unresolved = conflicts.filter((c) => choices[key(c)] === undefined);
  const canApply = unresolved.length === 0 && !busy;

  return (
    <GlassPanel className="mt-(--space-5)">
      <h2 className="mt-0 mb-(--space-2) text-(length:--text-lg) font-semibold">
        {m.merge_title({ source: proposal.source_label })}
      </h2>

      <ul className="mt-0 mb-(--space-5) grid list-none gap-(--space-2) p-0 text-(--color-text-muted)">
        <li>
          {rich(
            (s) => m.merge_new_roles({ count: summary.new_entries, ...s }),
            {
              shown: <strong>{summary.new_entries}</strong>,
            },
          )}
        </li>
        <li>
          {rich((s) => m.merge_matched(s), {
            shown: <strong>{summary.matched_entries}</strong>,
          })}
        </li>
        <li>
          {rich(
            (s) => m.merge_new_lines({ count: summary.new_bullets, ...s }),
            {
              shown: <strong>{summary.new_bullets}</strong>,
            },
          )}
        </li>
        {summary.new_details > 0 && (
          <li>
            {rich(
              (s) => m.merge_new_details({ count: summary.new_details, ...s }),
              { shown: <strong>{summary.new_details}</strong> },
            )}
          </li>
        )}
        <li>
          {rich((s) => m.merge_duplicates(s), {
            shown: <strong>{summary.duplicate_bullets}</strong>,
          })}
        </li>
      </ul>

      {conflicts.length > 0 && (
        <section className="" aria-label={m.merge_conflicts_label()}>
          <h3 className="mt-0 mb-(--space-2) flex items-center gap-(--space-2) text-(length:--text-sm)">
            <IconBulb size={16} />
            {m.merge_conflicts_title()}
          </h3>
          <p className="mt-0 mb-(--space-3) text-(length:--text-sm) text-(--color-text-muted)">
            {m.merge_conflicts_note()}
          </p>

          {conflicts.map((conflict) => {
            const id = key(conflict);
            return (
              <fieldset
                key={id}
                className="mt-0 mb-(--space-4) grid gap-(--space-2) rounded-(--radius-md) border border-(--color-border) p-(--space-3)"
                role="radiogroup"
              >
                <legend className="px-(--space-2) text-(length:--text-xs) tracking-[0.06em] text-(--color-text-muted) uppercase">
                  {FIELD_LABEL[conflict.field]()}
                </legend>
                {/*
                  No default selection. A pre-selected value is exactly the
                  heuristic this change refused, wearing a radio button.
                */}
                {(['existing', 'incoming'] as const).map((side) => (
                  <label
                    key={side}
                    className={cn(
                      'grid cursor-pointer grid-cols-[auto_1fr] items-start gap-(--space-2) rounded-(--radius-sm) border border-transparent px-(--space-3) py-(--space-2)',
                      choices[id] === side &&
                        'border-(--color-accent) bg-(--color-surface-raised)',
                    )}
                  >
                    <input
                      type="radio"
                      name={id}
                      className="sr-only"
                      checked={choices[id] === side}
                      onChange={() => setChoices((c) => ({ ...c, [id]: side }))}
                    />
                    {choices[id] === side ? (
                      <IconCheck size={16} />
                    ) : (
                      <IconFileText size={16} />
                    )}
                    <span className="grid min-w-0">
                      <strong>
                        {side === 'existing'
                          ? conflict.existing_value
                          : conflict.incoming_value}
                      </strong>
                      <small className="text-(length:--text-xs) text-(--color-text-muted)">
                        {side === 'existing'
                          ? m.merge_side_existing()
                          : m.merge_side_incoming({
                              source: proposal.source_label,
                            })}
                      </small>
                    </span>
                  </label>
                ))}
              </fieldset>
            );
          })}
        </section>
      )}

      {unresolved.length > 0 && (
        <Alert variant="warning">
          {m.merge_unresolved({ count: unresolved.length })}
        </Alert>
      )}

      <div className="mt-(--space-4) flex justify-end gap-(--space-3)">
        {/* Discarding is as easy as applying. */}
        <Button variant="outline" onClick={onDiscard} disabled={busy}>
          {m.merge_discard()}
        </Button>
        <Button
          disabled={!canApply}
          onClick={() =>
            onApply(
              conflicts.map((c) => ({
                existing: c.existing,
                field: c.field,
                keep: choices[key(c)],
              })),
            )
          }
        >
          {busy ? <Spinner /> : <IconCheck size={16} />}
          {m.merge_apply()}
        </Button>
      </div>
    </GlassPanel>
  );
}
