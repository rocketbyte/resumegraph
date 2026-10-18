import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { CareerProfileClient } from '../../api.js';
import { Loader } from '../../ui/index.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../billing/BillingProvider.js';
import './add-to-profile.css';
import { m } from '../../i18n/index.js';
import { IconArrowRight, IconCheck, IconSparkles } from '@tabler/icons-react';
import { Button, buttonVariants } from '@/components/ui/button';

export interface AddToProfileActionProps {
  runId: string;
  client: CareerProfileClient;
}

type State = 'offered' | 'adding' | 'proposed' | 'created' | 'quota' | 'failed';

/**
 * "Keep this experience on your career profile", as a card in the preview's
 * side column: always in view beside the tailoring it keeps, so it needs no
 * trigger to find, and a secondary button so it never competes with Edit.
 *
 * Offered, never automatic: ingestion is metered on its own allowance and
 * proposes a merge the candidate reviews on the career profile, so nothing here
 * writes the record itself.
 */
export function AddToProfileAction({ runId, client }: AddToProfileActionProps) {
  const [state, setState] = useState<State>('offered');
  const available = useAvailability('source_addition');
  const refreshUsage = useRefreshUsage();
  const spent = available?.allowed === false || state === 'quota';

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
    <section className="add-profile" aria-label={m.atp_dialog()}>
      {state === 'created' ? (
        <>
          <p className="add-profile__title">
            <IconCheck size={16} />
            {m.atp_created_title()}
          </p>
          <p className="add-profile__text">{m.atp_created_text()}</p>
          <div className="add-profile__actions">
            <Link
              className={buttonVariants({ size: 'sm' })}
              to="/global-resume"
            >
              {m.atp_open_profile()}
              <IconArrowRight size={14} />
            </Link>
          </div>
        </>
      ) : state === 'proposed' ? (
        <>
          <p className="add-profile__title">
            <IconCheck size={16} />
            {m.atp_proposed_title()}
          </p>
          <p className="add-profile__text">{m.atp_proposed_text()}</p>
          <div className="add-profile__actions">
            <Link
              className={buttonVariants({ size: 'sm' })}
              to="/global-resume"
            >
              {m.atp_review()}
              <IconArrowRight size={14} />
            </Link>
          </div>
        </>
      ) : (
        <>
          <p className="add-profile__title">
            <span className="add-profile__spark" aria-hidden="true">
              <IconSparkles size={14} />
            </span>
            {m.atp_offer_title()}
          </p>
          <p className="add-profile__text">{m.atp_offer_text()}</p>
          {spent && (
            <p className="add-profile__note add-profile__note--warn">
              {m.atp_spent()}
            </p>
          )}
          {state === 'failed' && (
            <p className="add-profile__note add-profile__note--danger">
              {m.atp_failed()}
            </p>
          )}
          <div className="add-profile__actions">
            <Button
              variant="outline"
              size="sm"
              disabled={state === 'adding' || spent}
              onClick={() => void add()}
            >
              {state === 'adding' ? (
                <>
                  <Loader variant="thinking" size="xs" /> {m.atp_working()}
                </>
              ) : (
                m.atp_confirm()
              )}
            </Button>
          </div>
        </>
      )}
    </section>
  );
}
