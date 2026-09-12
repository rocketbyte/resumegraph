import { useState } from 'react';
import type {
  ConflictResolution,
  MergeConflict,
  MergeProposal,
} from '@cvgs/core';
import { Alert, Button, GlassPanel, Icon, Spinner } from '../../ui/index.js';

const FIELD_LABEL: Record<MergeConflict['field'], string> = {
  company: 'Employer',
  title: 'Job title',
  start: 'Start date',
  end: 'End date',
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
      <h2 className="merge-review__title">Adding “{proposal.source_label}”</h2>

      <ul className="merge-review__summary">
        <li>
          <strong>{summary.new_entries}</strong> new{' '}
          {summary.new_entries === 1 ? 'role' : 'roles'}
        </li>
        <li>
          <strong>{summary.matched_entries}</strong> matched to roles you
          already have
        </li>
        <li>
          <strong>{summary.new_bullets}</strong> new{' '}
          {summary.new_bullets === 1 ? 'line' : 'lines'}
        </li>
        <li>
          <strong>{summary.duplicate_bullets}</strong> already on your record
        </li>
      </ul>

      {conflicts.length > 0 && (
        <section
          className="merge-conflicts"
          aria-label="Disagreements to resolve"
        >
          <h3 className="merge-conflicts__title">
            <Icon name="lightbulb" size={16} />
            These two documents disagree
          </h3>
          <p className="merge-conflicts__note">
            Nothing has been changed. Pick the one that is right — a more recent
            document is not automatically the more accurate one, so this is not
            a decision the system will make for you.
          </p>

          {conflicts.map((conflict) => {
            const id = key(conflict);
            return (
              <fieldset key={id} className="merge-conflict" role="radiogroup">
                <legend>{FIELD_LABEL[conflict.field]}</legend>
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
                    <Icon
                      name={choices[id] === side ? 'check' : 'description'}
                      size={16}
                    />
                    <span>
                      <strong>
                        {side === 'existing'
                          ? conflict.existing_value
                          : conflict.incoming_value}
                      </strong>
                      <small>
                        {side === 'existing'
                          ? 'On your career profile'
                          : `From “${proposal.source_label}”`}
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
        <Alert tone="warning">
          {unresolved.length} disagreement
          {unresolved.length === 1 ? '' : 's'} still to decide.
        </Alert>
      )}

      <div className="merge-review__actions">
        {/* Discarding is as easy as applying. */}
        <Button variant="secondary" onClick={onDiscard} disabled={busy}>
          Discard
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
          {busy ? <Spinner /> : <Icon name="check" size={16} />}
          Add to my career profile
        </Button>
      </div>
    </GlassPanel>
  );
}
