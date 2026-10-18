import { useState } from 'react';
import type {
  ConflictResolution,
  MergeConflict,
  MergeProposal,
} from '@cvgs/core';
import { GlassPanel, Loader } from '../../ui/index.js';
import { m, rich } from '../../i18n/index.js';
import { IconBulb, IconCheck, IconFileText } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';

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
    <GlassPanel className="merge-review">
      <h2 className="merge-review__title">
        {m.merge_title({ source: proposal.source_label })}
      </h2>

      <ul className="merge-review__summary">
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
        <section
          className="merge-conflicts"
          aria-label={m.merge_conflicts_label()}
        >
          <h3 className="merge-conflicts__title">
            <IconBulb size={16} />
            {m.merge_conflicts_title()}
          </h3>
          <p className="merge-conflicts__note">{m.merge_conflicts_note()}</p>

          {conflicts.map((conflict) => {
            const id = key(conflict);
            return (
              <fieldset key={id} className="merge-conflict" role="radiogroup">
                <legend>{FIELD_LABEL[conflict.field]()}</legend>
                {/*
                  No default selection. A pre-selected value is exactly the
                  heuristic this change refused, wearing a radio button.
                */}
                {(['existing', 'incoming'] as const).map((side) => (
                  <label
                    key={side}
                    className={
                      choices[id] === side
                        ? 'merge-conflict__option merge-conflict__option--selected'
                        : 'merge-conflict__option'
                    }
                  >
                    <input
                      type="radio"
                      name={id}
                      className="ui-visually-hidden"
                      checked={choices[id] === side}
                      onChange={() => setChoices((c) => ({ ...c, [id]: side }))}
                    />
                    {choices[id] === side ? (
                      <IconCheck size={16} />
                    ) : (
                      <IconFileText size={16} />
                    )}
                    <span>
                      <strong>
                        {side === 'existing'
                          ? conflict.existing_value
                          : conflict.incoming_value}
                      </strong>
                      <small>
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

      <div className="merge-review__actions">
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
          {busy ? (
            <Loader variant="pulse" size="xs" />
          ) : (
            <IconCheck size={16} />
          )}
          {m.merge_apply()}
        </Button>
      </div>
    </GlassPanel>
  );
}
