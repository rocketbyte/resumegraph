import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CareerProfileClient } from '../../api.js';
import { Alert, Button, GlassPanel, Icon, Spinner } from '../../ui/index.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../billing/BillingProvider.js';

export interface AddToRecordCardProps {
  runId: string;
  /** Injectable for tests; the real one is created by the caller. */
  client: CareerProfileClient;
}

type State =
  | { kind: 'offered' }
  | { kind: 'adding' }
  | { kind: 'proposed' }
  | { kind: 'created' }
  | { kind: 'quota' }
  | { kind: 'failed' };

/**
 * "Add what you just wrote to your career profile."
 *
 * The record is supposed to accumulate what the candidate has done, and until
 * now the only way to put a finished run into it was to leave the flow, open
 * the Career profile screen, and find the run in a list of sources. So the record
 * stayed empty for anyone who did not go looking, which is most people — the
 * feature existed and was not reachable from the one place it is obviously
 * wanted.
 *
 * **Offered, never automatic.** `profile-ingestion` is metered on its own
 * allowance and proposes a merge the candidate reviews; folding a run in behind
 * their back would spend that allowance without asking and put model-written
 * prose into the record with no one having read it. So this button does exactly
 * what the Career profile screen's own "add a source" does — it starts #41's
 * ingestion and hands off to the same review — and nothing here writes the
 * record itself.
 */
export function AddToRecordCard({ runId, client }: AddToRecordCardProps) {
  const [state, setState] = useState<State>({ kind: 'offered' });
  const available = useAvailability('source_addition');
  const refreshUsage = useRefreshUsage();
  const spent = available?.allowed === false || state.kind === 'quota';

  async function add() {
    setState({ kind: 'adding' });
    try {
      const result = await client.addSource({ run_id: runId });
      if (result.ok) {
        // The proposal id is not carried here on purpose: the Career profile
        // screen loads the owner's pending merge itself, so holding a second
        // copy of that state would be a way for the two to disagree.
        setState({ kind: 'created' in result ? 'created' : 'proposed' });
        return;
      }
      setState({
        kind: result.reason === 'quota_exceeded' ? 'quota' : 'failed',
      });
    } catch {
      setState({ kind: 'failed' });
    } finally {
      refreshUsage();
    }
  }

  if (state.kind === 'created') {
    return (
      <GlassPanel className="aside-card">
        <h3 className="aside-card__title">
          <Icon name="check" size={16} />
          Your career profile is ready
        </h3>
        <p className="aside-card__note">
          This resume became your record — there was nothing to merge it with
          yet. Every job you tailor for from now on starts from it.
        </p>
        <p className="aside-card__note">
          Worth an edit: the summary and headline were written for <em>this</em>{' '}
          job. Your record should describe you, not one posting.
        </p>
        <Link className="btn btn--primary" to="/global-resume">
          Open your career profile
          <Icon name="arrow_forward" size={18} />
        </Link>
      </GlassPanel>
    );
  }

  if (state.kind === 'proposed') {
    return (
      <GlassPanel className="aside-card">
        <h3 className="aside-card__title">
          <Icon name="check" size={16} />
          Ready to review
        </h3>
        <p className="aside-card__note">
          Nothing has changed on your career profile yet — you decide what gets
          kept.
        </p>
        <Link className="btn btn--primary" to="/global-resume">
          Review the changes
          <Icon name="arrow_forward" size={18} />
        </Link>
      </GlassPanel>
    );
  }

  return (
    <GlassPanel className="aside-card">
      <h3 className="aside-card__title">
        <Icon name="save" size={16} />
        Add to your career profile
      </h3>
      <p className="aside-card__note">
        Keep this experience on your permanent record, so the next job you
        tailor for starts from everything you have done — not from a file you
        have to find again.
      </p>

      {spent && (
        <Alert tone="warning">
          You have used this month’s allowance for adding to your career
          profile. Your tailored resumes are unaffected.
        </Alert>
      )}
      {state.kind === 'failed' && (
        <Alert tone="danger">
          That could not be added. Nothing on your career profile has changed.
        </Alert>
      )}

      <Button
        onClick={() => void add()}
        disabled={state.kind === 'adding' || spent}
        variant="secondary"
      >
        {state.kind === 'adding' ? (
          <>
            <Spinner size="1rem" /> Working out what is new…
          </>
        ) : (
          <>
            Add this experience
            <Icon name="save" size={18} />
          </>
        )}
      </Button>
    </GlassPanel>
  );
}
