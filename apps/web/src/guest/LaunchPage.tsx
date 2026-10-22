import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { TemplateIdSchema } from '@resumegraph/core';
import {
  createAccountClient,
  createBlankRunClient,
  createResumeClient,
  type AccountClient,
  type BlankRunClient,
  type ResumeClient,
} from '../api.js';
import { editorPath } from '../routes/documentRoutes.js';
import { ensureGuestSession } from './session.js';
import { GuestSignUpDialog } from './GuestSignUpDialog.js';
import { LaunchScreen, type LaunchState } from './LaunchScreen.js';

/**
 * - `new` — a blank resume, from the landing page's "create" buttons;
 * - `tailor` — the tailoring flow, from its "tailor" buttons;
 * - `resume` — any other address: the newest resume, or a new one.
 */
export type LaunchIntent = 'new' | 'tailor' | 'resume';

export interface LaunchPageProps {
  intent: LaunchIntent;
  /** Injectable for tests. */
  startSession?: () => Promise<void>;
  accountClient?: Pick<AccountClient, 'getUsage'>;
  blankClient?: BlankRunClient;
  resumeClient?: Pick<ResumeClient, 'listRuns'>;
}

/**
 * The few seconds between a landing-page button and the app: the guest session
 * starts, then the visitor is taken where they asked to go. Nothing is asked of
 * them. A visitor who has started all the blank resumes a guest may is told so
 * kindly, and offered an account or their resumes — never a count.
 */
export function LaunchPage({
  intent,
  startSession = ensureGuestSession,
  accountClient,
  blankClient,
  resumeClient,
}: LaunchPageProps) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const parsed = TemplateIdSchema.safeParse(params.get('template'));
  const template = parsed.success ? parsed.data : undefined;
  const [state, setState] = useState<LaunchState>('launching');
  const [signingUp, setSigningUp] = useState(false);
  const started = useRef(false);

  const open = useCallback(
    (runId: string, adopt: boolean) =>
      navigate(editorPath(runId, adopt ? template : undefined), {
        replace: true,
        state: { adoptTemplate: adopt && Boolean(template) },
      }),
    [navigate, template],
  );

  const newest = useCallback(async () => {
    const runs = await (resumeClient ?? createResumeClient()).listRuns();
    return runs[0]?.run_id;
  }, [resumeClient]);

  const launch = useCallback(async () => {
    setState('launching');
    try {
      await startSession();
      if (intent === 'tailor') {
        navigate('/resumes/new', { replace: true });
        return;
      }
      if (intent === 'resume') {
        const id = await newest();
        if (id) return open(id, false);
      }
      const usage = await (accountClient ?? createAccountClient()).getUsage();
      if (usage.guest?.blank === false) {
        setState('limit');
        return;
      }
      const blanks = blankClient ?? createBlankRunClient();
      open((await blanks.createBlankRun()).run_id, true);
    } catch {
      setState('failed');
    }
  }, [
    intent,
    startSession,
    accountClient,
    blankClient,
    navigate,
    newest,
    open,
  ]);

  // Once: React's development double-mount must not make two resumes.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void launch();
  }, [launch]);

  async function openNewest() {
    const id = await newest().catch(() => undefined);
    if (id) open(id, false);
  }

  return (
    <>
      <LaunchScreen
        state={state}
        onRetry={() => void launch()}
        onCreateAccount={() => setSigningUp(true)}
        onOpenResumes={() => void openNewest()}
      />
      <GuestSignUpDialog
        open={signingUp}
        onClose={() => setSigningUp(false)}
        onAccount={() => navigate('/resumes', { replace: true })}
      />
    </>
  );
}
