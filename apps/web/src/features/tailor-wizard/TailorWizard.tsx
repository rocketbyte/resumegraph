import { useEffect, useMemo, useRef, useState } from 'react';
import {
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  AnimatePresence,
  LazyMotion,
  MotionConfig,
  domMax,
  m as motion,
} from 'motion/react';
import { DEFAULT_TEMPLATE_ID, type CareerProfile } from '@resumegraph/core';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  createCareerProfileClient,
  createTailorClient,
  type CareerProfileClient,
  type ResumeClient,
  type TailorClient,
} from '../../api.js';
import { useRun } from '../../hooks/useRun.js';
import { getLocale } from '../../paraglide/runtime.js';
import { m } from '../../i18n/index.js';
import { useDocumentLinks } from '../applications/documentLinks.js';
import { landingUrl } from '../auth/landingUrl.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../billing/BillingProvider.js';
import { presentedResumeText } from '../tailor/resumeText.js';
import { AnalysisStep } from './AnalysisStep.js';
import { BuildingStep } from './BuildingStep.js';
import { CoachingStep } from './CoachingStep.js';
import { JobStep } from './JobStep.js';
import { ResumeStep } from './ResumeStep.js';
import { TemplateStep } from './TemplateStep.js';
import { Leaving } from './Leaving.js';
import { FRAME, FRAME_OUT, STEP, stepVariants } from './motion.js';
import { NO_SOURCE, intakeOf, type Source } from './source.js';

export type WizardStep =
  'resume' | 'job' | 'analysis' | 'coaching' | 'building' | 'template';

/** The four steps the candidate sees (#152); the internal ones map onto them. */
const SHOWN: Record<WizardStep, { n: number; name: () => string }> = {
  resume: { n: 1, name: m.wiz_step_resume },
  job: { n: 2, name: m.wiz_step_job },
  analysis: { n: 3, name: m.wiz_step_questions },
  coaching: { n: 3, name: m.wiz_step_questions },
  building: { n: 4, name: m.wiz_step_writing },
  template: { n: 4, name: m.wiz_step_ready },
};
const TOTAL = 4;
const ORDER: readonly WizardStep[] = [
  'resume',
  'job',
  'analysis',
  'coaching',
  'building',
  'template',
];

export interface TailorWizardProps {
  /** Injectable for tests; default to the fetch-backed clients. */
  client?: TailorClient;
  profileClient?: CareerProfileClient;
  resumeClient?: ResumeClient;
  /** Offer typing a resume in. Off for guests, who upload. */
  allowCreate?: boolean;
  /** A visitor without an account (#117): no record, no tracker, no download. */
  guest?: boolean;
}

/**
 * Tailoring, as one full-screen wizard (#139) — for a guest from the landing
 * page and for a signed-in candidate alike.
 *
 * It slides in over whatever screen opened it and drives the same `useRun`
 * the staged workspace did: the same requests, the same single batch of
 * answers, the same retry. Before the run there are two inputs and Back
 * between them; once the run exists the wizard follows it, and leaving asks
 * first, because the run is kept.
 */
export default function TailorWizard({
  client,
  profileClient,
  resumeClient,
  allowCreate = true,
  guest = false,
}: TailorWizardProps) {
  const tailorClient = useMemo(() => client ?? createTailorClient(), [client]);
  const recordClient = useMemo(
    () => profileClient ?? createCareerProfileClient(),
    [profileClient],
  );
  const run = useRun(tailorClient);
  const navigate = useNavigate();
  const availability = useAvailability('run');
  const refreshUsage = useRefreshUsage();

  /* A run that reached a result or failed has settled its reservation. */
  const settled = run.phase === 'review' || run.phase === 'error';
  useEffect(() => {
    if (settled) refreshUsage();
  }, [settled, refreshUsage]);

  /* The career record, the default source when there is one. */
  const [record, setRecord] = useState<CareerProfile | null>(null);
  const [source, setSource] = useState<Source>(NO_SOURCE);
  useEffect(() => {
    if (guest) return;
    let alive = true;
    recordClient
      .getCareerProfile()
      .then((p) => {
        if (!alive || !p) return;
        setRecord(p);
        setSource((s) => (s === NO_SOURCE ? { ...s, kind: 'record' } : s));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [recordClient, guest]);

  /* Tailoring for a tracked application (#125): its posting fills the job. */
  const [search] = useSearchParams();
  const applicationId = search.get('application');
  const links = useDocumentLinks();
  const [application, setApplication] = useState<{
    id: string;
    posting: string;
    company: string;
  } | null>(null);
  const [jobText, setJobText] = useState('');
  useEffect(() => {
    if (!applicationId || !links.client) return;
    let alive = true;
    links.client
      .get(applicationId)
      .then((view) => {
        if (!alive || !view) return;
        setApplication({
          id: view.id,
          posting: view.posting_text ?? '',
          company: view.company,
        });
        setJobText((current) => current || (view.posting_text ?? ''));
      })
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [applicationId, links.client]);

  /* Entered on an existing run: pick its interview up. */
  const { id: resumeRunId } = useParams<{ id: string }>();
  const { resume, start } = run;
  useEffect(() => {
    if (resumeRunId) void resume(resumeRunId);
  }, [resumeRunId, resume]);

  /* Started from a document in the library: the posting came with it. */
  const { state } = useLocation();
  const handoff = state as { sourceRunId?: string; jobText?: string } | null;
  const handedOff = useRef(false);
  useEffect(() => {
    const sourceRunId = handoff?.sourceRunId;
    const posting = handoff?.jobText;
    if (!sourceRunId || !posting || handedOff.current) return;
    handedOff.current = true;
    void (async () => {
      const view = await tailorClient.getRun(sourceRunId);
      const text = presentedResumeText(
        view,
        view.presentation?.edits ?? [],
        view.presentation?.template_id ?? DEFAULT_TEMPLATE_ID,
      );
      /* An empty document falls through to the Resume step rather than
         quietly tailoring from the career record instead. */
      if (!text) return;
      await start({ resume_text: text }, posting);
    })();
  }, [handoff, tailorClient, start]);

  /* ---- Which step is showing ---------------------------------------- */

  const [pre, setPre] = useState<'resume' | 'job'>('resume');
  const [continued, setContinued] = useState(false);
  /* The finished resume is assembled on the Building step before it is dressed. */
  const [assembled, setAssembled] = useState(false);
  const derived: WizardStep | null =
    run.phase === 'intake'
      ? pre
      : run.phase === 'analyzing'
        ? 'analysis'
        : run.phase === 'interview'
          ? /* A reopened interview has nothing new to show before it. */
            continued || resumeRunId
            ? 'coaching'
            : 'analysis'
          : run.phase === 'writing'
            ? 'building'
            : run.phase === 'review'
              ? assembled
                ? 'template'
                : 'building'
              : null;
  /* A failure is shown where it happened. */
  const lastStep = useRef<WizardStep>('resume');
  if (derived) lastStep.current = derived;
  const step = derived ?? lastStep.current;
  const index = ORDER.indexOf(step);
  const shown = SHOWN[step];

  const previous = useRef(index);
  const direction = index >= previous.current ? 1 : -1;
  useEffect(() => {
    previous.current = index;
  }, [index]);

  /* ---- Leaving ------------------------------------------------------- */

  const [closing, setClosing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const location = useLocation();
  const inAppHistory =
    ((window.history.state as { idx?: number } | null)?.idx ?? 0) > 0;

  function exitTo() {
    if (run.runId && run.phase === 'review') {
      navigate(`/resumes/${run.runId}`, {
        replace: true,
        state: { tailoredAt: Date.now() },
      });
    } else if (inAppHistory && location.key !== 'default') {
      navigate(-1);
    } else if (guest) {
      if (run.runId) navigate(`/resumes/${run.runId}`, { replace: true });
      else window.location.assign(landingUrl(getLocale()));
    } else {
      navigate('/resumes', { replace: true });
    }
  }

  const inFlight =
    run.runId !== null && run.phase !== 'review' && run.phase !== 'error';
  function requestLeave() {
    if (inFlight) setConfirming(true);
    else setClosing(true);
  }

  /* Escape leaves, as from any dialog — unless a dialog of its own is open. */
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || confirming || e.defaultPrevented) return;
      if ((e.target as HTMLElement | null)?.closest('[role="dialog"]')) return;
      requestLeave();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  });

  /* ---- Starting the run --------------------------------------------- */

  async function startRun() {
    if (availability?.allowed === false) return;
    const intake = await intakeOf(source);
    await start(
      intake,
      jobText,
      application
        ? {
            id: application.id,
            edited: !application.posting || jobText !== application.posting,
          }
        : undefined,
    );
  }

  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user">
        <AnimatePresence onExitComplete={exitTo}>
          {!closing && [
            /* The app stays in view behind the sheet, dimmed: the wizard is
               laid over it, not a place of its own. */
            <motion.div
              key="backdrop"
              aria-hidden="true"
              className="fixed inset-0 z-50 bg-[rgb(15_23_42/0.28)] backdrop-blur-[2px]"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1, transition: { duration: 0.24 } }}
              exit={{ opacity: 0, transition: { duration: 0.22 } }}
              onClick={requestLeave}
            />,
            <motion.div
              key="wizard"
              role="dialog"
              aria-modal="true"
              aria-label={m.nav_tailor()}
              /* A page over the app: it travels the whole width, raised by a
                 deep shadow on its leading edge and marked with a slim line
                 of the brand's blue. */
              className="fixed inset-y-0 right-0 left-0 z-50 flex flex-col overflow-hidden bg-ground shadow-[-24px_0_60px_-12px_rgb(15_23_42/0.35),-2px_0_8px_rgb(15_23_42/0.08)]"
              initial={{ x: '100%' }}
              animate={{ x: 0, transition: FRAME }}
              exit={{ x: '100%', transition: FRAME_OUT }}
            >
              <header className="relative z-10 grid h-19 shrink-0 grid-cols-[1fr_auto_1fr] items-center gap-4 px-[max(1rem,env(safe-area-inset-left))] sm:px-10">
                <span className="flex min-w-0 items-center gap-2.5">
                  <DocumentMark />
                  <span className="truncate text-[0.9375rem] font-bold max-sm:sr-only">
                    {m.app_name()}
                  </span>
                </span>
                <Progress n={shown.n} name={shown.name()} />
                <Button
                  variant="ghost"
                  className="justify-self-end font-semibold text-(--color-text-muted)"
                  aria-label={m.wiz_close()}
                  onClick={requestLeave}
                >
                  {inFlight ? m.wiz_save_exit() : m.wiz_close_short()}
                </Button>
              </header>

              <p className="sr-only" aria-live="polite">
                {m.wiz_step_of({
                  index: shown.n,
                  total: TOTAL,
                  name: shown.name(),
                })}
              </p>

              <main className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto px-[max(1rem,env(safe-area-inset-left))] py-6 sm:px-6 sm:py-10 [@media(max-height:820px)]:py-5">
                <AnimatePresence
                  mode="popLayout"
                  custom={direction}
                  initial={false}
                >
                  <motion.div
                    key={run.phase === 'error' ? `error-${step}` : step}
                    custom={direction}
                    variants={stepVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={STEP}
                  >
                    <Leaving>
                      {run.phase === 'error' ? (
                        <Failure
                          message={run.error}
                          canRetry={run.canRetry}
                          onRetry={run.retry}
                          onLeave={() => setClosing(true)}
                        />
                      ) : step === 'resume' ? (
                        <ResumeStep
                          source={source}
                          onSource={setSource}
                          hasRecord={record !== null}
                          allowCreate={allowCreate && !guest}
                          onNext={() => setPre('job')}
                        />
                      ) : step === 'job' ? (
                        <JobStep
                          jobText={jobText}
                          onJobText={setJobText}
                          caption={
                            application
                              ? m.track_intake_from({
                                  company: application.company,
                                })
                              : undefined
                          }
                          availability={availability}
                          onBack={() => setPre('resume')}
                          onStart={() => void startRun()}
                        />
                      ) : step === 'analysis' ? (
                        <AnalysisStep
                          analyzing={run.phase === 'analyzing'}
                          requirements={run.requirements}
                          questions={run.questions}
                          job={run.job}
                          matchScore={run.matchScore}
                          onContinue={() => setContinued(true)}
                          onWriteNow={run.writeNow}
                        />
                      ) : step === 'coaching' ? (
                        <CoachingStep run={run} />
                      ) : step === 'building' ? (
                        <BuildingStep
                          progress={run.progress}
                          result={run.result ?? undefined}
                          jobTitle={run.job?.title}
                          onAssembled={() => setAssembled(true)}
                        />
                      ) : run.result && run.runId ? (
                        <TemplateStep
                          runId={run.runId}
                          result={run.result}
                          initialTemplate={DEFAULT_TEMPLATE_ID}
                          matchScore={run.matchScore}
                          matchScoreAfter={run.matchScoreAfter}
                          jobTitle={run.job?.title}
                          guest={guest}
                          resumes={resumeClient}
                          onFinish={() => setClosing(true)}
                        />
                      ) : null}
                    </Leaving>
                  </motion.div>
                </AnimatePresence>
              </main>
            </motion.div>,
          ]}
        </AnimatePresence>

        <Dialog open={confirming} onOpenChange={setConfirming}>
          <DialogContent closeLabel={m.common_close()}>
            <DialogHeader>
              <DialogTitle>{m.wiz_leave_title()}</DialogTitle>
              <DialogDescription>{m.wiz_leave_text()}</DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setConfirming(false);
                  setClosing(true);
                }}
              >
                {m.wiz_leave()}
              </Button>
              <Button onClick={() => setConfirming(false)}>
                {m.wiz_stay()}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </MotionConfig>
    </LazyMotion>
  );
}

/** Where the candidate is: the step's name, its number out of four, and a bar. */
function Progress({ n, name }: { n: number; name: string }) {
  return (
    <div className="flex w-[min(15rem,40vw)] flex-col items-center gap-2">
      <p className="text-[0.8125rem] leading-[1.125rem] font-semibold whitespace-nowrap text-(--color-text-muted)">
        {name}
        <span aria-hidden="true"> · </span>
        {m.wiz_step_count({ index: n, total: TOTAL })}
      </p>
      <ol className="grid w-full grid-cols-4 gap-1" aria-hidden="true">
        {Array.from({ length: TOTAL }, (_, i) => (
          <li
            key={i}
            className="relative h-1 overflow-hidden rounded-full bg-(--color-border)"
          >
            <motion.span
              className="absolute inset-0 origin-left rounded-full bg-(--color-accent)"
              initial={false}
              animate={{ scaleX: i < n ? 1 : 0 }}
              transition={{ type: 'spring', stiffness: 120, damping: 22 }}
            />
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The product's mark as the wizard shows it: a page with three lines. */
function DocumentMark() {
  return (
    <svg
      width="28"
      height="28"
      viewBox="0 0 28 28"
      aria-hidden="true"
      className="shrink-0 text-(--color-accent)"
    >
      <rect x="5" y="3" width="18" height="22" rx="3" fill="currentColor" />
      <rect x="9" y="9" width="10" height="2" rx="1" fill="#fff" />
      <rect x="9" y="13" width="10" height="2" rx="1" fill="#fff" />
      <rect x="9" y="17" width="6" height="2" rx="1" fill="#fff" />
    </svg>
  );
}

/** A failed step, said plainly, with the retry the run already supports. */
function Failure({
  message,
  canRetry,
  onRetry,
  onLeave,
}: {
  message: string | null;
  canRetry: boolean;
  onRetry(): void;
  onLeave(): void;
}) {
  return (
    <div className="mx-auto flex max-w-lg flex-col items-center gap-5 text-center">
      <h1 className="font-heading text-2xl font-semibold">{m.crash_title()}</h1>
      {message && (
        <Alert variant="destructive" role="alert" className="text-left">
          {message}
        </Alert>
      )}
      <div className="flex gap-2">
        <Button variant="outline" onClick={onLeave}>
          {m.common_close()}
        </Button>
        {canRetry && <Button onClick={onRetry}>{m.common_try_again()}</Button>}
      </div>
    </div>
  );
}
