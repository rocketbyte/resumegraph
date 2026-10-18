import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { DEFAULT_TEMPLATE_ID, type CareerProfile } from '@resumegraph/core';
import {
  createCareerProfileClient,
  createTailorClient,
  type CareerProfileClient,
  type TailorClient,
} from '../../api.js';
import { useRun, type Phase } from '../../hooks/useRun.js';
import { IntakePanel } from '../../components/IntakePanel.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../billing/BillingProvider.js';
import { UsageGate } from '../billing/UsageGate.js';
import { presentedResumeText } from './resumeText.js';
import { InterviewDialog } from './InterviewDialog.js';
import { useDocumentLinks } from '../applications/documentLinks.js';
import { m } from '../../i18n/index.js';
import { Buddy } from '@/components/buddy/Buddy';
import { IconChecklist, IconFileText, IconMessages } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { GlassPanel } from '@/components/GlassPanel';
import { Stepper, type StepItem } from '@/components/Stepper';

/*
 * The first step is named for the STAGE, not for an action or an input.
 *
 * It does two things — establish what we tailor from, and what we tailor it for
 * — and only the second is always required. So every input-shaped label is
 * wrong somewhere: `Upload` names an action that is one of three routes and is
 * skipped entirely when there is a record; `Resume` names the half that usually
 * needs nothing, leaving the mandatory half unnamed.
 *
 * `Prepare` covers both halves without claiming either, and keeps the parallel
 * the other two already have: three stages of one process, in the order they
 * happen.
 */
const steps = (): readonly StepItem[] => [
  { label: m.tailor_step_prepare(), icon: IconFileText },
  { label: m.tailor_step_interview(), icon: IconMessages },
  { label: m.tailor_step_review(), icon: IconChecklist },
];

/** Map the run phase to the stepper's 0-based position. */
function stepIndexForPhase(phase: Phase): number {
  if (phase === 'intake' || phase === 'analyzing') return 0;
  if (phase === 'interview') return 1;
  return 2; // writing | review | error
}

export interface TailorWorkspaceProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: TailorClient;
  /** The career-record client, so the intake can default to it. Injectable too. */
  profileClient?: CareerProfileClient;
  /** Offer typing a resume in beside uploading one. On by default. */
  allowCreate?: boolean;
}

/** The staged tailoring workspace: Prepare → Interview → Review, in the shell. */
export function TailorWorkspace({
  client,
  profileClient,
  allowCreate,
}: TailorWorkspaceProps) {
  const tailorClient = useMemo(() => client ?? createTailorClient(), [client]);
  const recordClient = useMemo(
    () => profileClient ?? createCareerProfileClient(),
    [profileClient],
  );
  const run = useRun(tailorClient);
  const runAvailable = useAvailability('run');
  const refreshUsage = useRefreshUsage();
  /* A run that reached a result or failed has settled its reservation. */
  const settled = run.phase === 'review' || run.phase === 'error';
  useEffect(() => {
    if (settled) refreshUsage();
  }, [settled, refreshUsage]);
  const current = stepIndexForPhase(run.phase);

  /* The interview is a dialog: it opens when the run reaches it, and closes
     itself once the resume is written. */
  const [coachOpen, setCoachOpen] = useState(false);
  useEffect(() => {
    if (run.phase === 'interview') setCoachOpen(true);
  }, [run.phase]);

  /*
   * Tailoring for a tracked application (#125): its posting fills the job box,
   * and the run is linked to it by the server. Without the shell's client (a
   * bare test render) the mode is simply off.
   */
  const [search] = useSearchParams();
  const applicationId = search.get('application');
  const links = useDocumentLinks();
  const [application, setApplication] = useState<{
    id: string;
    posting: string;
    company: string;
  } | null>(null);
  useEffect(() => {
    if (!applicationId || !links.client) return;
    let alive = true;
    links.client
      .get(applicationId)
      .then(
        (view) =>
          alive &&
          view &&
          setApplication({
            id: view.id,
            posting: view.posting_text ?? '',
            company: view.company,
          }),
      )
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [applicationId, links.client]);

  /* A written resume is reviewed where it lives: its own page. */
  const navigate = useNavigate();
  const { refresh: refreshLinks } = links;
  useEffect(() => {
    if (run.phase === 'review' && application) refreshLinks();
  }, [run.phase, application, refreshLinks]);
  useEffect(() => {
    if (run.phase === 'review' && run.runId) {
      navigate(`/resumes/${run.runId}`, {
        replace: true,
        state: { tailoredAt: Date.now() },
      });
    }
  }, [run.phase, run.runId, navigate]);

  /*
   * Entered on an existing run: pick its interview up rather than starting a
   * new one. Guarded on the id so a re-render does not re-enter the flow, and
   * `resume` reports its own failure through the same error phase as `start`.
   */
  const { id: resumeRunId } = useParams<{ id: string }>();
  const { resume } = run;
  useEffect(() => {
    if (resumeRunId) void resume(resumeRunId);
  }, [resumeRunId, resume]);

  /*
   * Started from a document in the library: the card asked for the posting, and
   * this screen does the rest.
   *
   * The handoff arrives as router STATE rather than a query string — a posting
   * is the candidate's own paste, often hundreds of words, and has no business
   * in an address bar, a history entry or a referrer.
   *
   * It goes through the SAME `start` the intake panel calls. The only thing the
   * library could not supply is which job; everything after that — analysis,
   * the interview, a posting that yields no questions at all — is already owned
   * here, and a second copy of it in a dialog would be the copy nobody
   * exercises.
   *
   * Guarded by a ref, not by state: this must run once per navigation, and
   * `start` moves the phase, which re-renders this component.
   */
  const { state } = useLocation();
  const handoff = state as { sourceRunId?: string; jobText?: string } | null;
  const started = useRef(false);
  const { start } = run;
  useEffect(() => {
    const sourceRunId = handoff?.sourceRunId;
    const jobText = handoff?.jobText;
    if (!sourceRunId || !jobText || started.current) return;
    started.current = true;
    void (async () => {
      /*
       * The document as its owner last saw it: the writer's output with their
       * own edits applied, which is what `presentedResumeText` exists to
       * produce and what the download already writes to a file.
       *
       * Fetched here rather than carried through the router. Router state is
       * kept in the browser's history entry, and a resume does not belong in
       * one — the id does, and the text is one owner-scoped read away.
       */
      const view = await tailorClient.getRun(sourceRunId);
      const text = presentedResumeText(
        view,
        view.presentation?.edits ?? [],
        view.presentation?.template_id ?? DEFAULT_TEMPLATE_ID,
      );
      /*
       * No text means the run has no document in it. The card only offers this
       * on a FINISHED document, so this is close to unreachable — but passing
       * `null` here would not be a harmless fallback: `null` means "tailor from
       * my career record", so the candidate would get a run built from a
       * different source than the card they pressed, and nothing would say so.
       *
       * Falling through to the Prepare step instead. They are on the screen
       * that asks for a source, which is the honest thing to show someone whose
       * chosen source turned out to be empty.
       */
      if (!text) return;
      await start({ resume_text: text }, jobText);
    })();
  }, [handoff, tailorClient, start]);

  /*
   * The record, so the intake can default to it.
   *
   * A failure leaves it null, which degrades to asking for a document — the
   * flow still works, it just loses the shortcut.
   */
  const [record, setRecord] = useState<CareerProfile | null>(null);
  useEffect(() => {
    let alive = true;
    recordClient
      .getCareerProfile()
      .then((p) => alive && setRecord(p))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [recordClient]);

  return (
    <div className="flex flex-col gap-(--space-5)">
      {/* The way back out lives in the top bar on this route — not repeated here. */}
      <header>
        <h1 className="text-(length:--text-2xl) font-bold tracking-(--tracking-snug)">
          {m.nav_tailor()}
        </h1>
        <p className="mt-(--space-2) max-w-[44rem] text-(--color-text-muted)">
          {m.tailor_lede()}
        </p>
      </header>

      <div className="flex justify-center border-y border-(--color-border) py-(--space-4)">
        <Stepper steps={steps()} current={current} />
      </div>

      {current === 0 &&
        (run.phase === 'analyzing' ? (
          <GlassPanel
            className="flex flex-col items-center gap-(--space-3) text-center"
            aria-live="polite"
          >
            {/* Decorative: the panel is the live region and the caption below
                  is what gets announced. */}
            <Buddy mood="thinking" size={120} />
            <p>{m.tailor_analyzing()}</p>
          </GlassPanel>
        ) : (
          <>
            <UsageGate operation="run" availability={runAvailable} />
            <IntakePanel
              record={record}
              allowCreate={allowCreate}
              job={
                application
                  ? {
                      text: application.posting,
                      caption: m.track_intake_from({
                        company: application.company,
                      }),
                    }
                  : undefined
              }
              onContinue={(resume, jobText) => {
                if (runAvailable?.allowed === false) return;
                void run.start(
                  resume,
                  jobText,
                  application
                    ? {
                        id: application.id,
                        edited:
                          !application.posting ||
                          jobText !== application.posting,
                      }
                    : undefined,
                );
              }}
            />
          </>
        ))}

      {current === 1 && run.currentQuestion && (
        <GlassPanel className="mx-auto flex max-w-[52rem] flex-col items-center gap-(--space-4) text-center [&_h2]:m-0 [&_h2]:text-(length:--text-xl) [&_h2]:font-bold [&>p]:m-0 [&>p]:max-w-[36rem] [&>p]:text-(--color-text-muted)">
          <h2>
            {run.job
              ? m.tailor_ready_for({ title: run.job.title })
              : m.tailor_ready()}
          </h2>
          <p>{m.tailor_questions_intro({ count: run.questions.length })}</p>
          <Button onClick={() => setCoachOpen(true)}>
            <IconMessages size={16} />
            {run.cursor > 0
              ? m.menu_continue_interview()
              : m.tailor_open_interview()}
          </Button>
        </GlassPanel>
      )}

      <InterviewDialog
        run={run}
        open={
          coachOpen && (run.phase === 'interview' || run.phase === 'writing')
        }
        onClose={() => setCoachOpen(false)}
      />

      {current === 2 && (
        <>
          {run.phase === 'writing' && (
            <GlassPanel
              className="flex flex-col items-center gap-(--space-3) text-center"
              aria-live="polite"
            >
              <Buddy mood="typing" size={120} />
              <p>{m.tailor_writing()}</p>
              <pre className="m-0 max-h-48 w-full overflow-auto rounded-(--radius-md) bg-(--color-surface-2) p-(--space-3) text-left font-mono text-(length:--text-xs) whitespace-pre-wrap text-(--color-text-muted)">
                {run.progress}
              </pre>
            </GlassPanel>
          )}

          {run.phase === 'error' && (
            <>
              <Alert variant="destructive">{run.error}</Alert>
              {run.canRetry && (
                <Button onClick={run.retry}>{m.common_try_again()}</Button>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
