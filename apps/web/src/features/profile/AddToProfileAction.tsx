import { useId, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CareerProfileClient } from '../../api.js';
import { Button, Icon, Spinner, cx, useDismiss } from '../../ui/index.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../billing/BillingProvider.js';
import './add-to-profile.css';

export interface AddToProfileActionProps {
  runId: string;
  client: CareerProfileClient;
  /** Opened on arrival, when the candidate has just finished the interview. */
  announce?: boolean;
}

type State = 'offered' | 'adding' | 'proposed' | 'created' | 'quota' | 'failed';

/**
 * "Keep this experience on your career profile", as one of the resume's
 * actions.
 *
 * Offered, never automatic: ingestion is metered on its own allowance and
 * proposes a merge the candidate reviews on the career profile, so nothing here
 * writes the record itself.
 */
export function AddToProfileAction({
  runId,
  client,
  announce = false,
}: AddToProfileActionProps) {
  const [open, setOpen] = useState(announce);
  const [seen, setSeen] = useState(announce);
  const [state, setState] = useState<State>('offered');
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const available = useAvailability('source_addition');
  const refreshUsage = useRefreshUsage();
  const spent = available?.allowed === false || state === 'quota';
  const done = state === 'proposed' || state === 'created';

  useDismiss(open && state !== 'adding', root, () => setOpen(false));

  async function add() {
    setState('adding');
    try {
      const result = await client.addSource({ run_id: runId });
      if (result.ok) setState('created' in result ? 'created' : 'proposed');
      else setState(result.reason === 'quota_exceeded' ? 'quota' : 'failed');
    } catch {
      setState('failed');
    } finally {
      refreshUsage();
    }
  }

  return (
    <div className="add-profile" ref={root}>
      <button
        type="button"
        className={cx(
          'ui-btn ui-btn--md add-profile__trigger',
          done && 'add-profile__trigger--done',
        )}
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen((o) => !o);
          setSeen(true);
        }}
      >
        <Icon name={done ? 'check' : 'person'} size={16} />
        {done ? 'Added to profile' : 'Add to profile'}
        {announce && !seen && (
          <span className="add-profile__dot" aria-hidden="true" />
        )}
      </button>

      {open && (
        <div
          id={panelId}
          className="add-profile__panel"
          role="dialog"
          aria-label="Add to your career profile"
        >
          {state === 'created' ? (
            <>
              <p className="add-profile__title">
                <Icon name="check" size={16} />
                Your career profile is ready
              </p>
              <p className="add-profile__text">
                This resume became your profile. The summary was written for
                this job, so it’s worth a quick edit to describe you instead.
              </p>
              <div className="add-profile__actions">
                <Link
                  className="ui-btn ui-btn--primary ui-btn--sm"
                  to="/global-resume"
                >
                  Open your career profile
                  <Icon name="arrow_forward" size={14} />
                </Link>
              </div>
            </>
          ) : state === 'proposed' ? (
            <>
              <p className="add-profile__title">
                <Icon name="check" size={16} />
                Ready to review
              </p>
              <p className="add-profile__text">
                Nothing has changed on your career profile yet. You decide what
                gets kept.
              </p>
              <div className="add-profile__actions">
                <Link
                  className="ui-btn ui-btn--primary ui-btn--sm"
                  to="/global-resume"
                >
                  Review the changes
                  <Icon name="arrow_forward" size={14} />
                </Link>
              </div>
            </>
          ) : (
            <>
              <p className="add-profile__title">
                <span className="add-profile__spark" aria-hidden="true">
                  <Icon name="sparkle" size={14} />
                </span>
                Keep this experience
              </p>
              <p className="add-profile__text">
                Add what you told us to your career profile, so the next job you
                tailor for starts from everything you’ve done.
              </p>
              {spent && (
                <p className="add-profile__note add-profile__note--warn">
                  You’ve used this month’s allowance for adding to your career
                  profile. Your resumes are unaffected.
                </p>
              )}
              {state === 'failed' && (
                <p className="add-profile__note add-profile__note--danger">
                  That couldn’t be added. Nothing on your career profile has
                  changed.
                </p>
              )}
              <div className="add-profile__actions">
                <Button
                  variant="ghost"
                  size="sm"
                  disabled={state === 'adding'}
                  onClick={() => setOpen(false)}
                >
                  Not now
                </Button>
                <Button
                  size="sm"
                  disabled={state === 'adding' || spent}
                  onClick={() => void add()}
                >
                  {state === 'adding' ? (
                    <>
                      <Spinner size="0.875rem" /> Working out what’s new…
                    </>
                  ) : (
                    'Add to career profile'
                  )}
                </Button>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
