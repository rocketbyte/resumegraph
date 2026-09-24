import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import {
  DEFAULT_TEMPLATE_ID,
  resumeToText,
  type CareerProfile,
} from '@cvgs/core';
import {
  createCareerProfileClient,
  createTailorClient,
  type CareerProfileClient,
  type TailorClient,
} from '../../api.js';
import { useRun, type Phase } from '../../hooks/useRun.js';
import { IntakePanel } from '../../components/IntakePanel.js';
import { ResumeView } from '../../components/ResumeView.js';
import {
  Alert,
  Button,
  GlassPanel,
  Icon,
  DocumentLoader,
  Stepper,
  type StepItem,
} from '../../ui/index.js';
import { MatchScoreCard } from '../../components/MatchScoreCard.js';
import { AddToRecordCard } from './AddToRecordCard.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../billing/BillingProvider.js';
import { UsageGate } from '../billing/UsageGate.js';
import { presentedResumeText } from './resumeText.js';
import { CoachPlan, InterviewDialog } from './InterviewDialog.js';
import './tailor.css';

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
const STEPS: readonly StepItem[] = [
  { label: 'Prepare', icon: 'description' },
  { label: 'Interview', icon: 'forum' },
  { label: 'Review', icon: 'fact_check' },
] as const;

/** Map the run phase to the stepper's 0-based position. */
function stepIndexForPhase(phase: Phase): number {
  if (phase === 'intake' || phase === 'analyzing') return 0;
  if (phase === 'interview') return 1;
  return 2; // writing | review | error
}

export interface TailorWorkspaceProps {
  /** Injectable for tests; defaults to the real fetch-backed client. */
  client?: TailorClient;
  /** The career-record client, for the review step's offer. Injectable too. */
  profileClient?: CareerProfileClient;
}

/** The staged tailoring workspace: Prepare → Interview → Review, in the shell. */
export function TailorWorkspace({
  client,
  profileClient,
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
   * The record, so the intake can default to it. Read once here rather than
   * inside the panel: the review step's own card already uses this client, and
   * two components fetching the same record would be two chances to disagree
   * about whether the owner has one.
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
    <div className="tailor-ws">
      {/* The way back out lives in the top bar on this route — not repeated here. */}
      <header className="tailor-ws__head">
        <h1>Tailor to a job</h1>
        <p className="tailor-ws__lede">
          Your experience is analyzed against the posting's requirements, then
          the gaps are closed with your own words — never invented.
        </p>
      </header>

      <div className="tailor-ws__rail">
        <Stepper steps={STEPS} current={current} />
      </div>

      {current === 0 && (
        <>
          {run.phase === 'analyzing' ? (
            <GlassPanel className="tailor-ws__working" aria-live="polite">
              {/* Decorative: the panel is the live region and the caption below
                  is what gets announced. */}
              <DocumentLoader decorative size="3.5rem" />
              <p>Analyzing the posting against your resume…</p>
            </GlassPanel>
          ) : (
            <>
              <UsageGate operation="run" availability={runAvailable} />
              <IntakePanel
                record={record}
                onContinue={(resume, jobText) => {
                  if (runAvailable?.allowed === false) return;
                  void run.start(resume, jobText);
                }}
              />
            </>
          )}
        </>
      )}

      {current === 1 && run.currentQuestion && (
        <GlassPanel className="coach-page">
          <h2>
            {run.job
              ? `Your interview for ${run.job.title} is ready`
              : 'Your interview is ready'}
          </h2>
          <p>
            {run.questions.length}{' '}
            {run.questions.length === 1 ? 'question' : 'questions'} about what
            the posting asks for and your resume does not show yet. Your answers
            are what the resume is written from.
          </p>
          <CoachPlan />
          <Button onClick={() => setCoachOpen(true)}>
            <Icon name="forum" size={16} />
            {run.cursor > 0 ? 'Continue interview' : 'Open the interview'}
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
            <GlassPanel className="tailor-ws__working" aria-live="polite">
              <DocumentLoader decorative size="3.5rem" />
              <p>Writing your tailored resume…</p>
              <pre className="tailor-ws__stream">{run.progress}</pre>
            </GlassPanel>
          )}

          {run.phase === 'review' && run.result && (
            <ReviewStep
              matchScore={run.matchScore}
              matchScoreAfter={run.matchScoreAfter}
              result={run.result}
              runId={run.runId}
              profileClient={recordClient}
            />
          )}

          {run.phase === 'error' && (
            <Alert tone="danger">Something went wrong: {run.error}</Alert>
          )}
        </>
      )}
    </div>
  );
}

interface ReviewStepProps {
  /** The original resume's match, from `gap_analyst`. */
  matchScore: number | null;
  /** The tailored resume's match (#27); absent for a run that predates it. */
  matchScoreAfter?: number | null;
  result: import('@cvgs/core').TailoredResume;
  /** The run this resume belongs to, for the link into its editor (#29). */
  runId: string | null;
  profileClient: CareerProfileClient;
}

/**
 * The split review: the document on the left, the insights on the right. Every
 * insight is read off the `TailoredResume` the writer already returned — the
 * score, its `changes`, and its `still_missing`. No further model call.
 */
function ReviewStep({
  matchScore,
  matchScoreAfter,
  result,
  runId,
  profileClient,
}: ReviewStepProps) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard?.writeText(resumeToText(result));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable — ignore */
    }
  }

  return (
    <div className="tailor-ws__split tailor-ws__split--review">
      <section className="review-doc" aria-label="Resume preview">
        <div className="review-doc__bar">
          <h2>Resume preview</h2>
          <div className="review-doc__actions">
            <Button variant="secondary" size="sm" onClick={() => void copy()}>
              <Icon name="copy" size={16} />
              {copied ? 'Copied!' : 'Copy as text'}
            </Button>
            {/* The flow ends at a document the candidate can use, not at a
                block of text (#29). */}
            {runId && (
              <Link
                to={`/resumes/${runId}/editor`}
                className="ui-btn ui-btn--primary ui-btn--sm"
              >
                <Icon name="auto_fix" size={16} />
                Open in editor
              </Link>
            )}
          </div>
        </div>
        <div className="review-doc__page">
          <ResumeView resume={result} showAudit={false} />
        </div>
      </section>

      <aside className="interview-aside" aria-label="Insights">
        <MatchScoreCard before={matchScore} after={matchScoreAfter ?? null} />

        {runId && <AddToRecordCard runId={runId} client={profileClient} />}

        {result.changes.length > 0 && (
          <GlassPanel className="aside-card">
            <h3 className="aside-card__title">
              <Icon name="auto_fix" size={16} />
              Key improvements
            </h3>
            <ul className="aside-tips">
              {result.changes.map((change, i) => (
                <li key={i}>
                  <Icon name="check" size={16} />
                  <span>{change}</span>
                </li>
              ))}
            </ul>
          </GlassPanel>
        )}

        {result.still_missing.length > 0 && (
          <GlassPanel className="aside-card aside-card--warn">
            <h3 className="aside-card__title">
              <Icon name="lightbulb" size={16} />
              Still not evidenced
            </h3>
            <p className="aside-card__note">
              Left out rather than invented. Add real proof and run again.
            </p>
            <ul className="aside-tips">
              {result.still_missing.map((item, i) => (
                <li key={i}>
                  <Icon name="more" size={16} />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </GlassPanel>
        )}
      </aside>
    </div>
  );
}
