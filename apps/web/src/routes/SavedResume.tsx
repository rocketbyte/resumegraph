import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Link,
  useLocation,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import {
  asResumeObject,
  DEFAULT_TEMPLATE_ID,
  languageName,
  exportWatermarks,
  planRenews,
  type RunView,
  type UsageView,
} from '@resumegraph/core';
import {
  createAccountClient,
  createCareerProfileClient,
  createResumeClient,
  createTranslationClient,
  type AccountClient,
  type CareerProfileClient,
  type ResumeClient,
  type TranslationClient,
} from '../api.js';
import { TranslateMenu } from '../features/translation/TranslateMenu.js';
import { useResumeTranslation } from '../features/translation/useResumeTranslation.js';
import { useExportPdf } from '../features/template/useExportPdf.js';
import { TemplateDocument } from '@resumekit/react';
import { DownloadMenu } from '../features/template/DownloadMenu.js';
import { downloadResumeText } from '../features/template/downloadResume.js';
import { MatchScoreCard } from '../components/MatchScoreCard.js';
import { JobPostingDialog } from '../components/JobPostingDialog.js';
import { useInterviewLink } from '../features/tailor/InterviewLauncher.js';
import { AddToProfileAction } from '../features/profile/AddToProfileAction.js';
import { ApplicationAction } from '../features/applications/ApplicationAction.js';
import { ShareAction } from '../features/sharing/sharing.js';
import { relativeTime } from '../relativeTime.js';
import { statusLabel } from '../documentStatus.js';
import { useAccountPrompt } from '../features/billing/accountPrompt.js';
import { m, rich } from '../i18n/index.js';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import {
  IconCheck,
  IconDotsVertical,
  IconMessages,
  IconPencil,
  IconSparkles,
  IconWand,
} from '@tabler/icons-react';
import { Button, buttonVariants } from '@/components/ui/button';
import { Alert } from '@/components/ui/alert';
import { LoadingState } from '@/components/LoadingState';
import { Card } from '@/components/Card';
import { SidePanelCard, SidePanelColumn } from '@/components/SidePanel';
import { PAGE } from '@/components/page';

export interface SavedResumeProps {
  /** Injectable for tests; defaults to the real fetch-backed clients. */
  client?: ResumeClient;
  accountClient?: AccountClient;
  profileClient?: CareerProfileClient;
  translationClient?: TranslationClient;
}

const STAT =
  'm-0 flex flex-1 flex-col gap-[2px] rounded-lg bg-(--color-accent-tile) px-[12px] py-[10px]';

/* The writer's account of what it changed: body copy at full strength. */
const CHANGE =
  'm-0 flex gap-[10px] rounded-(--radius-xl) bg-(--color-accent-tint) px-[13px] py-[12px] text-[12.5px] leading-[1.55] text-pretty text-(--color-text)';

const TICK =
  'mt-px grid size-[18px] flex-none place-items-center rounded-[50%]';

/**
 * One saved run: the document it produced, and the account of how it was made.
 *
 * Both halves matter. The score says the resume improved; the changes say how,
 * in the writer's own words, and `still_missing` says what it refused to
 * fabricate. Those live in a column that does NOT scroll with the document —
 * they used to, so on the second page of a resume the account of what was done
 * to it was simply gone.
 *
 * The coverage figure is REQUIREMENTS, not keywords. The reference design shows
 * "KEYWORDS 28 / 34" and this page cannot honestly show it: `job.keywords` is
 * capped at eight for display, so the denominator would mean "how many we show"
 * rather than "how many the posting has", and matching keyword text against the
 * resume puts a precise number on a crude test ("Go" matching "Google") on the
 * one page whose whole subject is not overstating things. Requirements are what
 * the audit actually scored, and the count shares its rule with the score beside
 * it. See `resume-preview-redesign`.
 */
export function SavedResume({
  client,
  accountClient,
  profileClient,
  translationClient,
}: SavedResumeProps) {
  const { id } = useParams<{ id: string }>();
  const [run, setRun] = useState<RunView | null>(null);
  const [error, setError] = useState(false);
  const [usage, setUsage] = useState<UsageView | null>(null);
  const interviewLink = useInterviewLink();
  /*
   * Set by the interview when it finishes and opens this page: the document is
   * reloaded, since it may be the page that was already underneath.
   */
  const { state } = useLocation();
  const tailoredAt = (state as { tailoredAt?: number } | null)?.tailoredAt;

  useEffect(() => {
    if (!id) return;
    const c = client ?? createResumeClient();
    let alive = true;
    c.getRun(id)
      .then((r) => alive && setRun(r))
      .catch(() => alive && setError(true));
    return () => {
      alive = false;
    };
  }, [id, client, tailoredAt]);

  const account = useMemo(
    () => accountClient ?? createAccountClient(),
    [accountClient],
  );
  /*
   * The export entitlement, read the same way the editor reads it. A product
   * boundary rather than a security one, and it falls CLOSED: a failed read
   * must not silently unlock a paid format.
   */
  useEffect(() => {
    let alive = true;
    account
      .getUsage()
      .then((u) => alive && setUsage(u))
      .catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [account]);
  /* Whether this resume's PDF carries the brand mark (#169): assumed until the
     plan is known, as the server marks a file whose plan it cannot read. */
  const watermarked =
    !usage || exportWatermarks(usage.plan, run?.funded_by).length > 0;

  /*
   * Translation (#100). A switch replaces the resume this page shows, so after
   * one the run is read again — and the usage, whose translation count moved.
   */
  const translations = useMemo(
    () => translationClient ?? createTranslationClient(),
    [translationClient],
  );
  const reload = useCallback(async () => {
    if (!id) return;
    const c = client ?? createResumeClient();
    setRun(await c.getRun(id));
    account
      .getUsage()
      .then(setUsage)
      .catch(() => undefined);
  }, [id, client, account]);
  const translation = useResumeTranslation(id, translations, reload);
  const recordClient = useMemo(
    () => profileClient ?? createCareerProfileClient(),
    [profileClient],
  );
  /* Present only without an account: then the account is what keeps it. */
  const requestAccount = useAccountPrompt();

  if (error) {
    return (
      <div data-slot="page" className={PAGE}>
        <Alert variant="destructive">{m.saved_load_failed()}</Alert>
      </div>
    );
  }
  if (run === null) {
    return <LoadingState label={m.saved_loading()} />;
  }

  /*
   * A run that produced nothing has no document to frame, no score to explain
   * and nothing to edit. It gets the status and stops — the editor entry is
   * ABSENT rather than disabled, which `resume-library` requires.
   */
  if (!run.result) {
    return (
      <div data-slot="page" className={PAGE}>
        <PreviewHeader
          run={run}
          id={id}
          watermarked={watermarked}
          client={client}
        />
        {/*
         * What is happening, and what the candidate can do about it.
         *
         * This printed the stored status into a sentence — "This resume is
         * awaiting_answers — no tailored result yet" — which is a node name
         * shown to the person who paid for the run, and it offered nothing to
         * press. The one state that is waiting on THEM was the one state that
         * looked most like a dead end.
         *
         * So each state says its own sentence, and the state that needs the
         * candidate carries the way to satisfy it.
         */}
        <Card>
          {run.status === 'awaiting_answers' ? (
            <>
              <p>{m.saved_questions_waiting()}</p>
              <Link
                {...interviewLink(id as string)}
                className={buttonVariants()}
              >
                <IconMessages size={16} />
                {m.saved_answer_now()}
              </Link>
            </>
          ) : run.status === 'failed' ? (
            /*
             * Deliberately says NOTHING about the allowance.
             *
             * A run that fails during analysis is refunded (`meter.release`);
             * one that fails while WRITING is not — the reservation was already
             * spent and nothing gives it back. `status: 'failed'` cannot tell
             * the two apart from here, so any sentence about charging would be
             * true for one candidate and false for the other. The honest thing
             * is to report what happened and leave billing to the screen that
             * actually knows.
             */
            <p className="text-(--color-text-muted)">{m.saved_failed()}</p>
          ) : (
            <p className="text-(--color-text-muted)">{m.saved_working()}</p>
          )}
        </Card>
      </div>
    );
  }

  const { changes, still_missing: stillMissing } = run.result;

  /*
   * How much of the POSTING this resume now evidences — the audit's own
   * requirements, evidenced over total (`requirementCoverage`).
   *
   * NOT the keyword figure the reference design shows. `job.keywords` is capped
   * at eight for display, so `n / 8` would print a denominator meaning "how many
   * keywords we show you" while reading as "how many the posting has". Both or
   * neither: a count with no denominator is a number nobody can read.
   */
  const coverage =
    run.requirements_evidenced != null &&
    run.requirements_total != null &&
    run.requirements_total > 0;

  /*
   * A document written from scratch has no posting behind it — so no match
   * score, no requirement audit and no account of what the writer changed,
   * because there was no writer. Absent reads as `tailored`: every document was
   * one before the blank page existed.
   */
  const scratch = run.origin === 'scratch';

  return (
    <div
      data-slot="page"
      className={cn(
        PAGE,
        /* Reserves the pinned column's width; a document with no column
           reserves nothing. */
        !scratch &&
          'pe-[calc(var(--side-panel-w)+var(--side-panel-gutter))] max-[60rem]:pe-0 print:pe-0',
      )}
    >
      <PreviewHeader
        run={run}
        id={id}
        watermarked={watermarked}
        client={client}
      />

      {/* A page on its own ground, the way the editor presents the same
          document — one resume should not look like two objects. */}
      <section
        className="flex flex-col items-center rounded-(--radius-2xl) bg-(--color-canvas-sunken) px-[30px] pt-[30px] pb-[40px] max-[60rem]:p-(--space-4) in-data-guest:bg-transparent in-data-guest:pt-(--space-3) in-data-guest:max-[60rem]:pt-(--space-3) print:bg-transparent print:p-0 print:shadow-none"
        aria-label={m.saved_preview_label()}
        aria-busy={translation.switching !== null}
      >
        {/*
         * The document's own settings, on a bar just above the page — apart
         * from the header's actions on it. The language is a property of the
         * resume, and reads that way here.
         */}
        <div className="flex w-[min(100%,8.5in)] flex-col">
          <div className="flex items-center gap-(--space-2) rounded-(--radius-xl) bg-(--color-surface) px-[12px] py-[8px] shadow-[inset_0_0_0_1px_var(--color-border)] print:hidden">
            <span
              className="text-[12.5px] font-medium text-(--color-text-muted)"
              id="preview-language"
            >
              {m.saved_language()}
            </span>
            <TranslateMenu
              languages={translation.languages}
              switching={translation.switching}
              failure={translation.failure}
              retryAfterS={translation.retryAfterS}
              remaining={
                usage?.translations_limit === null
                  ? usage.allowance_ended
                    ? 0
                    : null
                  : usage?.translations_remaining
              }
              once={usage ? !planRenews(usage.plan) : undefined}
              onOpen={translation.refresh}
              onSelect={(language) => void translation.switchTo(language)}
              triggerClassName={cn(buttonVariants(), 'min-h-8')}
              labelledBy="preview-language"
            />
          </div>
          <div
            className={cn(
              /* No paper of its own: the document draws its sheets, and a white
                 card behind them showed through the gap between pages. */
              'pt-(--space-4)',
              translation.switching &&
                'relative [&>:not([role=status])]:opacity-35 [&>:not([role=status])]:transition-opacity [&>:not([role=status])]:duration-160 [&>:not([role=status])]:ease-(--ease-out)',
            )}
          >
            <TemplateDocument
              resume={asResumeObject(run.result.resume_object)}
              presentation={run.presentation}
              /* The brand mark this resume's file will carry (#169). */
              watermarks={
                usage ? exportWatermarks(usage.plan, run.funded_by) : undefined
              }
              shrinkToFit
            />
            {translation.switching && (
              <div
                className="absolute inset-0 grid place-content-center justify-items-center gap-(--space-2) text-(length:--text-sm) font-medium text-(--color-text)"
                role="status"
              >
                <Spinner className="size-5" />
                {m.tr_translating({
                  language: languageName(translation.switching),
                })}
              </div>
            )}
          </div>
        </div>
      </section>

      {/*
       * The whole column, not just its empty cards.
       *
       * It is titled "How this resume was tailored", and for a document nobody
       * tailored that question has no answer rather than an empty one — the
       * score card drew a blank tile, and the improvements card drew nothing at
       * all. A panel that reports on work is absent when there was no work.
       */}
      {!scratch && (
        <SidePanelColumn label={m.saved_how_tailored()}>
          <SidePanelCard>
            {/* The same card the live review renders — #27 exists to stop this
              page keeping a second copy of it. */}
            <MatchScoreCard
              before={run.match_score ?? null}
              after={run.match_score_after ?? null}
              unattended={run.unattended === true}
            />

            {/*
             * Figures the run genuinely produced. Absent rather than zeroed when
             * it produced none: a run predating these fields showing "0 changes"
             * would be reporting a failure that did not happen.
             */}
            {(coverage || changes.length > 0 || stillMissing.length > 0) && (
              <div className="flex gap-[8px]">
                {coverage ? (
                  <p className={STAT}>
                    <span className="text-[10px] font-bold tracking-[0.08em] text-(--color-text-muted) uppercase">
                      {m.saved_requirements()}
                    </span>
                    <span className="text-[14px] font-bold text-(--color-accent-ink) tabular-nums">
                      {run.requirements_evidenced} / {run.requirements_total}
                    </span>
                  </p>
                ) : (
                  changes.length > 0 && (
                    <p className={STAT}>
                      <span className="text-[10px] font-bold tracking-[0.08em] text-(--color-text-muted) uppercase">
                        {m.saved_changes_made()}
                      </span>
                      <span className="text-[14px] font-bold text-(--color-accent-ink) tabular-nums">
                        {changes.length}
                      </span>
                    </p>
                  )
                )}
                {stillMissing.length > 0 && (
                  <p className={STAT}>
                    <span className="text-[10px] font-bold tracking-[0.08em] text-(--color-text-muted) uppercase">
                      {m.saved_gaps_left()}
                    </span>
                    <span className="text-[14px] font-bold text-(--color-accent-ink) tabular-nums">
                      {stillMissing.length}
                    </span>
                  </p>
                )}
              </div>
            )}
          </SidePanelCard>

          {/*
           * Shown for EITHER half of what the writer reported.
           *
           * This card was gated on `changes.length` alone, and the gaps lived
           * inside it — so a run that changed nothing and reported three
           * unevidenced requirements displayed neither. The candidate whose
           * resume needed the most explanation got none of it, and the count in
           * the stats above said "3" beside a panel that showed nothing.
           *
           * The two are separate findings from the same writer: what it did,
           * and what it refused to claim. Either one alone is worth a card.
           */}
          {(changes.length > 0 || stillMissing.length > 0) && (
            <SidePanelCard
              grow
              header={
                <h2 className="m-0 flex items-center gap-[9px] text-[11px] font-bold tracking-[0.12em] text-(--color-accent-ink) uppercase">
                  <IconWand size={15} />
                  {changes.length > 0
                    ? m.saved_key_improvements()
                    : m.saved_whats_missing()}
                </h2>
              }
            >
              {/*
               * The writer's own account of its work — evidence, not an audit.
               * Titled for what it is: these are the changes it made, not a
               * guarantee that each one improved the resume.
               */}
              {changes.map((change, i) => (
                <p className={CHANGE} key={i}>
                  <span
                    className={cn(
                      TICK,
                      'bg-(--color-success-weak) text-(--color-success-ink)',
                    )}
                    aria-hidden="true"
                  >
                    <IconCheck size={11} />
                  </span>
                  <span className="min-w-0 wrap-anywhere">{change}</span>
                </p>
              ))}
              {stillMissing.length > 0 && (
                <>
                  <h3 className="mt-(--space-2) mb-0 text-[11px] font-bold tracking-[0.08em] text-(--color-text-muted) uppercase">
                    {m.saved_still_not_evidenced()}
                  </h3>
                  {stillMissing.map((item, i) => (
                    <p className={CHANGE} key={i}>
                      {/* Declining to invent, not a failure: marked apart from
                          the changes rather than in green. */}
                      <span
                        className={cn(
                          TICK,
                          'bg-(--color-surface-3) text-(--color-text-muted)',
                        )}
                        aria-hidden="true"
                      >
                        <IconDotsVertical size={11} />
                      </span>
                      <span className="min-w-0 wrap-anywhere">{item}</span>
                    </p>
                  ))}
                  {/*
                   * The list becomes an OFFER when there is something the
                   * candidate can still say.
                   *
                   * These are the requirements the writer refused to claim —
                   * the product working exactly as designed. What was missing
                   * was the other half: a candidate reading "not evidenced" and
                   * having no way to say "I do have that, here is where". The
                   * run tells us which of these nobody was ever asked about
                   * (`questions` on a finished run); the rest have already been
                   * answered, and asking twice is how a resume gets talked into
                   * a claim rather than grounded in one.
                   *
                   * Deliberately understated. It sits under the gaps as a
                   * sentence with a link, not a primary button — some of these
                   * the candidate genuinely does not have, and a loud CTA would
                   * push them to invent something to fill it.
                   */}
                  {(run.questions?.length ?? 0) > 0 && (
                    <p className="mt-(--space-3) mb-0 border-t border-(--color-border) pt-(--space-3) text-(length:--text-sm) leading-[1.55] text-(--color-text-muted)">
                      {rich(m.saved_gap_offer, {
                        link: (
                          <Link {...interviewLink(id as string)}>
                            {m.saved_gap_offer_link()}
                          </Link>
                        ),
                      })}
                    </p>
                  )}
                </>
              )}
            </SidePanelCard>
          )}
          {/*
           * Keeping what the interview learned: last, after the tailoring it
           * keeps, and a card rather than a header button so it can say what
           * it does.
           */}
          {requestAccount ? (
            /*
             * Without an account there is no career profile to add to, and the
             * profile's allowance reads as spent — so a guest was told they had
             * reached a limit they never had. What keeps this work is an
             * account, and the card says that instead.
             */
            <SidePanelCard>
              <section
                className="flex flex-col gap-(--space-2)"
                aria-labelledby="keep-resume"
              >
                <h2
                  id="keep-resume"
                  className="m-0 flex items-center gap-(--space-2) text-[0.9375rem] font-semibold text-(--color-text)"
                >
                  <span
                    className="inline-flex size-6 items-center justify-center rounded-(--radius-full) bg-(image:--gradient-ai) text-(--color-on-accent)"
                    aria-hidden="true"
                  >
                    <IconSparkles size={14} />
                  </span>
                  {m.saved_guest_keep_title()}
                </h2>
                <p className="m-0 text-[0.8125rem] leading-[1.5] text-(--color-text-muted)">
                  {m.saved_guest_keep_text()}
                </p>
                <Button
                  size="sm"
                  className="mt-(--space-1) self-start"
                  onClick={requestAccount}
                >
                  {m.gate_create_account()}
                </Button>
              </section>
            </SidePanelCard>
          ) : (
            /* A background resume was written from the career record itself,
               with no answers: there is nothing new to add back to it. */
            id &&
            !run.unattended && (
              <SidePanelCard>
                <AddToProfileAction runId={id} client={recordClient} />
              </SidePanelCard>
            )
          )}
          <p className="m-0 px-(--space-1) text-(length:--text-xs) text-(--color-text-subtle)">
            {m.saved_ai_note()}
          </p>
        </SidePanelColumn>
      )}
    </div>
  );
}

/**
 * What the resume is, what it was tailored for, and what can be done with it.
 *
 * The role and company are on the run and were going unused — for a candidate
 * holding eleven resumes, which posting this one was built against is the most
 * useful fact about it. Omitted entirely when the run carries neither, rather
 * than rendered as an empty field.
 */
function PreviewHeader({
  run,
  id,
  watermarked,
  client,
}: {
  run: RunView;
  id?: string;
  watermarked: boolean;
  client?: ResumeClient;
}) {
  const resumeClient = useMemo(() => client ?? createResumeClient(), [client]);
  const { status: exportStatus, exportPdf } = useExportPdf(resumeClient);
  /* The guest pages present it the way the wizard presents a step. */
  const guest = useAccountPrompt() !== null;
  /*
   * Whether the posting is open lives in the ADDRESS, not in this component.
   *
   * The dialog is the right shape for the interaction — reference, over the
   * document, closing back onto the place the reader was — and a URL is the one
   * thing a dialog does not get for free. Putting the flag here buys all of it
   * back: Back closes the posting, a reload re-opens it, and the view can be
   * sent to someone who owns the run.
   *
   * Valueless (`?job`, not `?job=1`): it has one state worth expressing, and a
   * value invites a second one that nothing reads. Other params are carried
   * through both transitions, so opening the posting can never discard state
   * something else put in the URL.
   */
  const [params, setParams] = useSearchParams();
  const jobOpen = params.has('job');
  const setJobOpen = (open: boolean) => {
    const next = new URLSearchParams(params);
    if (open) next.set('job', '');
    else next.delete('job');
    setParams(next);
  };
  /* The share card, addressable the same way: the library's Share opens it. */
  const shareOpen = params.has('share');
  const setShareOpen = (open: boolean) => {
    const next = new URLSearchParams(params);
    if (open) next.set('share', '');
    else next.delete('share');
    setParams(next, { replace: true });
  };
  /*
   * Role, company, and when it last moved — each dropped rather than padded
   * when the run does not carry it, so the line never ends on a dangling
   * separator or an empty field.
   */
  /* Absent reads as `tailored`: every document was, before the blank page. */
  const scratch = run.origin === 'scratch';

  const job = [run.job?.title, run.job?.company].filter(Boolean).join(' · ');
  // Relative, because the question is "is this the current one?" and a date
  // makes the reader do the subtraction.
  const updated =
    run.updated_at &&
    m.saved_updated({ when: relativeTime(run.updated_at) ?? '' });
  const provenance = [job, updated].filter(Boolean).join(' · ');

  return (
    <header
      data-slot="preview-head"
      className={
        guest
          ? /* A centred heading, a line under it, and the actions: one column
               over the page, on the ground rather than in a card. */
            'flex flex-col items-center gap-(--space-5) pt-(--space-4) text-center print:hidden'
          : 'flex flex-wrap items-center gap-(--space-4) rounded-(--radius-2xl) bg-(--color-surface) px-[20px] py-[16px] shadow-[inset_0_0_0_1px_var(--color-border),var(--shadow-sm),var(--shadow-md)] min-[901px]:sticky min-[901px]:top-0 min-[901px]:z-3 print:static print:bg-transparent print:p-0 print:shadow-none'
      }
    >
      <div
        className={cn(
          'flex min-w-[min(18rem,100%)] flex-col',
          guest ? 'items-center gap-2' : 'flex-1 basis-0 gap-[3px]',
        )}
      >
        <div className="flex flex-wrap items-center gap-[10px]">
          {/*
           * What this document IS, which is not the same for both kinds.
           *
           * A document started from a blank page was announced as "Tailored
           * resume · Generated" and neither word was true: nothing tailored it
           * and nothing generated it — the candidate wrote it. Claiming
           * otherwise on the page they are about to send an employer is the
           * product describing work it did not do.
           *
           * The badge goes with it rather than being reworded. It reports what
           * the PIPELINE did, and for this document the pipeline did nothing;
           * an unfinished status still shows, because that is a fact about a
           * run and a scratch document has no run to be unfinished.
           */}
          <h1
            className={
              guest
                ? 'm-0 font-heading text-[2.125rem] leading-[1.24] font-bold tracking-[-0.025em] text-balance max-sm:text-[1.75rem]'
                : 'm-0 text-[21px] font-bold tracking-[-0.02em]'
            }
          >
            {scratch ? m.saved_title_resume() : m.saved_title_tailored()}
          </h1>
          {/*
           * The state, only while there IS one worth reporting.
           *
           * This printed `run.status` raw — `analyzing`, `awaiting_answers` —
           * beside the word "Generated" for a finished one. Both were pipeline
           * vocabulary on the page a candidate is about to send an employer
           * from, and "Generated" was the product taking credit on a page whose
           * whole job is to show the document.
           *
           * A finished resume now says nothing: it is on screen, which is the
           * only evidence anyone needed. The label comes from the same table the
           * library card reads, so the two cannot describe one run differently.
           */}
          {!scratch && run.status !== 'done' && (
            <span
              className="rounded-(--radius-full) bg-(--color-surface-2) px-[10px] py-[5px] text-[10.5px] font-bold tracking-[0.08em] text-(--color-text-muted) uppercase"
              data-status={run.status}
            >
              {statusLabel(run.status)}
            </span>
          )}
        </div>
        {(provenance || !scratch) && (
          <p
            className={cn(
              'm-0 flex min-w-0 whitespace-pre text-(--color-text-muted)',
              guest
                ? 'max-w-full flex-wrap justify-center text-base'
                : 'text-[12.5px]',
            )}
          >
            {/* A long job title gives way, so the actions keep their row. */}
            {job && (
              <span className="min-w-0 truncate" title={job}>
                {job}
              </span>
            )}
            {job && updated && <span aria-hidden="true"> · </span>}
            {updated && <span className="shrink-0">{updated}</span>}
            {/*
             * The posting is REFERENCE, not an action: it says which job this
             * resume is for, so it sits in the sentence that names that job
             * rather than competing with Download and Edit for a button.
             */}
            {!scratch && (
              <>
                {provenance && <span aria-hidden="true"> · </span>}
                <button
                  type="button"
                  className="shrink-0 cursor-pointer p-0 [font:inherit] text-(--color-accent) underline decoration-1 underline-offset-2 hover:decoration-2"
                  onClick={() => setJobOpen(true)}
                >
                  {m.saved_view_posting()}
                </button>
              </>
            )}
          </p>
        )}
      </div>

      {/*
       * A finished resume can be exported and can be corrected and re-templated
       * without re-running the tailoring (#29). An unfinished one has neither,
       * so both controls are absent rather than disabled.
       *
       * The POSTING is not one of those, which is why the group is no longer
       * gated on `run.result` as a whole. A run still awaiting answers has a
       * posting, and the candidate deciding what else to tell us is the one who
       * most needs to read it — that header offered nothing at all before.
       */}
      {run.result && (
        <div
          className={cn(
            'flex flex-wrap items-center gap-[9px]',
            guest ? 'justify-center' : 'ms-auto',
          )}
        >
          {/*
           * The posting. Reference before action, so it leads the group.
           *
           * LABELLED, having shipped icon-only first. The briefcase is the
           * least conventional glyph in this row and was carrying its meaning
           * alone — a briefcase reads as job, work, portfolio, business or bag
           * depending on who is looking. The row has the width; it was buying
           * space it did not need with comprehension it did.
           *
           * The three labels are parallel verbs and nouns of one weight —
           * `Job posting`, `Export`, `Edit` — rather than one of them
           * restating the page's own title.
           *
           * Gated on ORIGIN rather than on the parsed job summary. The server
           * derives `origin` from whether the run holds a posting at all,
           * which is exactly the condition the posting endpoint answers 404
           * on — so the two agree by construction, and the library menu's link
           * to `?job` always finds a dialog to open.
           *
           * `run.job` was the first gate here and was subtly wrong: it needs
           * the posting to have been ANALYZED, so a run still in `analyzing`
           * hid the one thing it had to show.
           */}
          {run.result && (
            <>
              {!scratch && id && run.status === 'done' && (
                <ApplicationAction runId={id} />
              )}
              {id && (
                <ShareAction
                  runId={id}
                  open={shareOpen}
                  onOpenChange={setShareOpen}
                />
              )}
              <DownloadMenu
                watermarked={watermarked}
                exporting={exportStatus.state === 'running'}
                label={m.saved_export()}
                triggerClassName={cn(
                  buttonVariants({ variant: 'outline' }),
                  '[&_[data-slot=caret]]:hidden',
                )}
                onExportPdf={() => exportPdf(run)}
                onExportText={() =>
                  downloadResumeText(
                    run,
                    run.presentation?.edits ?? [],
                    run.presentation?.template_id ?? DEFAULT_TEMPLATE_ID,
                  )
                }
              />
              <Link to={`/resumes/${id}/editor`} className={buttonVariants()}>
                <IconPencil size={16} />
                {m.common_edit()}
              </Link>
            </>
          )}
        </div>
      )}

      {/* Mounted only once there is a posting to open. It fetches nothing until
          `open` goes true, so a resume nobody opened the posting on costs the
          request it always did. */}
      {!scratch && id && (
        <JobPostingDialog
          open={jobOpen}
          onClose={() => setJobOpen(false)}
          runId={id}
          client={client}
        />
      )}
    </header>
  );
}
