import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DEFAULT_TEMPLATE_ID,
  MAX_POSTING_CHARS,
  type Availability,
  type CoverLetterView,
  type LetterNotes,
  type RunSummary,
} from '@resumegraph/core';
import {
  LetterQuotaError,
  NoCareerProfileError,
  TooManyAttemptsError,
  type CoverLetterClient,
} from '../../api.js';
import { documentDate, titleOf } from '../../documentTitle.js';
import { limitReached } from '../../relativeTime.js';
import { TEMPLATE_THUMBS } from '../template/thumbnails.js';
import { UsageGate } from '../billing/UsageGate.js';
import { CopyLetterButton } from './CopyLetterButton.js';
import { DownloadLetterButton } from './DownloadLetterButton.js';
import { LetterSheet } from './LetterSheet.js';
import { m, rich } from '../../i18n/index.js';
import { cn } from '@/lib/utils';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBriefcase,
  IconCheck,
  IconFileText,
  IconSparkles,
} from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { ROW_THUMB } from '@/features/library/libraryStyles';

type Step = 'source' | 'details' | 'writing' | 'letter';
type Tab = 'resume' | 'posting';
type Source =
  { kind: 'resume'; run: RunSummary } | { kind: 'posting'; text: string };

const STEPS = [
  m.composer_step_source,
  m.composer_step_details,
  m.composer_step_letter,
] as const;
const stepIndex = (step: Step) =>
  step === 'source' ? 0 : step === 'details' ? 1 : 2;

/* Past this, a list is easier to search than to scan. */
const FILTER_ABOVE = 6;

export interface CoverLetterComposerProps {
  open: boolean;
  onClose: () => void;
  client: Pick<
    CoverLetterClient,
    'generateCoverLetter' | 'generateFromPosting' | 'exportCoverLetterPdf'
  >;
  /** The candidate's finished tailored resumes — what a letter can be written from. */
  runs: RunSummary[];
  /** Opens on Details with this resume already chosen. */
  initialRunId?: string;
  /** Whether a letter can be written from `run`, or from a posting without one. */
  availabilityFor: (run?: RunSummary) => Availability | null;
  /** Told once a letter is written and saved. */
  onWritten: (letter: CoverLetterView) => void;
  /** Told when the server says nothing covers the letter: the count is stale. */
  onRefused?: () => void;
}

type WriteError =
  | { reason: 'profile' | 'quota' | 'failed' }
  | { reason: 'limited'; retryAfterS?: number };

const errorOf = (e: unknown): WriteError =>
  e instanceof NoCareerProfileError
    ? { reason: 'profile' }
    : e instanceof LetterQuotaError
      ? { reason: 'quota' }
      : e instanceof TooManyAttemptsError
        ? { reason: 'limited', retryAfterS: e.retryAfterS }
        : { reason: 'failed' };

/**
 * Writing a cover letter, in three named steps: where it comes from, the
 * candidate's direction, and the letter on its page.
 *
 * One modal throughout. It is picker-sized while it asks and widens for the
 * page; each step slides in the direction of travel, and none of it moves for
 * a reader who has asked for less motion.
 */
export function CoverLetterComposer({
  open,
  onClose,
  client,
  runs,
  initialRunId,
  availabilityFor,
  onWritten,
  onRefused,
}: CoverLetterComposerProps) {
  const [step, setStep] = useState<Step>('source');
  const [back, setBack] = useState(false);
  const [tab, setTab] = useState<Tab>('resume');
  const [source, setSource] = useState<Source | null>(null);
  const [posting, setPosting] = useState('');
  const [filter, setFilter] = useState('');
  const [recipient, setRecipient] = useState('');
  const [emphasis, setEmphasis] = useState('');
  const [reading, setReading] = useState(false);
  const [result, setResult] = useState<CoverLetterView | null>(null);
  const [error, setError] = useState<WriteError | null>(null);
  const stage = useRef<HTMLDivElement>(null);

  /* Every opening starts fresh — or on Details, when sent from a resume. */
  useEffect(() => {
    if (!open) return;
    const chosen = runs.find((r) => r.run_id === initialRunId);
    setStep(chosen ? 'details' : 'source');
    setBack(false);
    setTab('resume');
    setSource(chosen ? { kind: 'resume', run: chosen } : null);
    setPosting('');
    setFilter('');
    setRecipient('');
    setEmphasis('');
    setResult(null);
    setError(null);
    // Only on opening: `runs` arriving later must not reset a flow under way.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, initialRunId]);

  /* The new step's content is where focus belongs, not the old button. */
  useEffect(() => {
    if (open) stage.current?.focus({ preventScroll: true });
  }, [step, open]);

  function go(next: Step) {
    setBack(stepIndex(next) < stepIndex(step));
    setStep(next);
  }

  const shown = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return runs;
    return runs.filter((r) =>
      `${titleOf(r)} ${r.target_role ?? ''}`.toLowerCase().includes(q),
    );
  }, [runs, filter]);

  async function write() {
    if (!source) return;
    const notes: LetterNotes = {
      ...(recipient.trim() && { recipient: recipient.trim() }),
      ...(emphasis.trim() && { emphasis: emphasis.trim() }),
    };
    const direction = Object.keys(notes).length > 0 ? notes : undefined;
    setError(null);
    setReading(source.kind === 'posting');
    go('writing');
    /* The first delta means the posting has been read and writing has begun. */
    const onDelta = () => setReading(false);
    try {
      const letter =
        source.kind === 'resume'
          ? await client.generateCoverLetter(
              source.run.run_id,
              onDelta,
              direction,
            )
          : await client.generateFromPosting(source.text, onDelta, direction);
      setResult(letter);
      setBack(false);
      setStep('letter');
      onWritten(letter);
    } catch (e) {
      const refusal = errorOf(e);
      setError(refusal);
      if (refusal.reason === 'quota') onRefused?.();
      setBack(true);
      setStep('details');
    }
  }

  const availability = availabilityFor(
    source?.kind === 'resume' ? source.run : undefined,
  );
  const blocked = availability?.allowed === false;
  const index = stepIndex(step);

  const footer =
    step === 'source' ? (
      <>
        <Button variant="outline" onClick={onClose}>
          {m.common_cancel()}
        </Button>
        {tab === 'posting' && (
          <Button
            disabled={!posting.trim()}
            onClick={() => {
              setSource({ kind: 'posting', text: posting.trim() });
              go('details');
            }}
          >
            {m.common_continue()}
            <IconArrowRight size={16} />
          </Button>
        )}
      </>
    ) : step === 'details' ? (
      <>
        <Button variant="outline" onClick={() => go('source')}>
          <IconArrowLeft size={16} />
          {m.common_back()}
        </Button>
        <Button disabled={blocked} onClick={() => void write()}>
          {m.composer_write()}
          <IconSparkles size={16} />
        </Button>
      </>
    ) : step === 'letter' && result ? (
      <>
        <CopyLetterButton letter={result} />
        <DownloadLetterButton letter={result} client={client} />
        <Button onClick={onClose}>{m.common_done()}</Button>
      </>
    ) : undefined;

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!next && step !== 'writing') onClose();
      }}
    >
      <DialogContent
        size={index === 2 ? 'sheet' : 'wide'}
        showCloseButton={step !== 'writing'}
        closeLabel={m.common_close()}
      >
        <DialogHeader>
          <DialogTitle>
            {step === 'letter' && result
              ? (result.target_role ?? m.composer_your_letter())
              : m.composer_new()}
          </DialogTitle>
        </DialogHeader>
        <DialogBody>
          <ol
            className="mt-0 mb-(--space-4) flex list-none items-center gap-(--space-2) p-0 text-(length:--text-xs) font-semibold text-(--color-text-subtle)"
            aria-label={m.composer_steps()}
          >
            {STEPS.map((label, i) => (
              <li
                key={i}
                className={cn(
                  'inline-flex items-center gap-(--space-2)',
                  i > 0 &&
                    "before:mr-(--space-1) before:h-px before:w-6 before:bg-(--color-border) before:content-['']",
                  i === index && 'text-(--color-text)',
                )}
                aria-current={i === index ? 'step' : undefined}
              >
                <span
                  className={cn(
                    'inline-flex size-5 items-center justify-center rounded-(--radius-full) bg-(--color-surface-2) text-[0.6875rem] text-(--color-text-muted)',
                    i < index &&
                      'bg-(--color-accent-weak) text-(--color-accent)',
                    i === index &&
                      'bg-(--color-accent) text-(--color-on-accent)',
                  )}
                  aria-hidden="true"
                >
                  {i < index ? <IconCheck size={12} /> : i + 1}
                </span>
                {label()}
              </li>
            ))}
          </ol>

          <div
            key={step}
            ref={stage}
            tabIndex={-1}
            className={cn(
              'grid animate-composer-in gap-(--space-4) outline-none motion-reduce:animate-none',
              back && 'animate-composer-back',
            )}
          >
            {step === 'source' && (
              <>
                <div
                  className="inline-flex gap-(--space-1) justify-self-start rounded-lg bg-(--color-surface-2) p-(--space-1)"
                  role="tablist"
                  aria-label={m.composer_from_tabs()}
                >
                  {(
                    [
                      ['resume', m.composer_tab_resume()],
                      ['posting', m.composer_tab_posting()],
                    ] as const
                  ).map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      role="tab"
                      aria-selected={tab === value}
                      className={cn(
                        'cursor-pointer rounded-(--radius-md) bg-transparent px-(--space-4) py-(--space-2) text-(length:--text-sm) font-medium text-(--color-text-muted)',
                        tab === value &&
                          'bg-(--color-surface) text-(--color-text) shadow-(--shadow-sm)',
                      )}
                      onClick={() => setTab(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {tab === 'resume' ? (
                  runs.length === 0 ? (
                    <p className="text-(length:--text-sm) text-(--color-text-muted)">
                      {rich(m.composer_no_runs, {
                        link: (
                          <Link to="/resumes/new" onClick={onClose}>
                            {m.composer_tailor_first()}
                          </Link>
                        ),
                      })}
                    </p>
                  ) : (
                    <>
                      {runs.length > FILTER_ABOVE && (
                        <Input
                          aria-label={m.composer_find()}
                          placeholder={m.composer_find()}
                          value={filter}
                          onChange={(e) => setFilter(e.target.value)}
                        />
                      )}
                      <ul className="m-0 grid max-h-80 list-none overflow-y-auto rounded-lg border border-(--color-border) p-0 *:not-first:border-t *:not-first:border-(--color-border)">
                        {shown.map((run) => {
                          const Thumb =
                            TEMPLATE_THUMBS[
                              run.template_id ?? DEFAULT_TEMPLATE_ID
                            ];
                          const score =
                            run.match_score_after ?? run.match_score;
                          return (
                            <li key={run.run_id}>
                              <button
                                type="button"
                                className="grid w-full cursor-pointer grid-cols-[2rem_minmax(0,1fr)_auto_6rem_1rem] items-center gap-(--space-3) bg-transparent px-(--space-3) py-(--space-2) text-left text-(--color-text-muted) transition-[background] duration-(--dur-fast) ease-(--ease-out) hover:bg-(--color-surface-2) hover:text-(--color-accent) focus-visible:bg-(--color-surface-2) focus-visible:text-(--color-accent) max-[40rem]:grid-cols-[2rem_minmax(0,1fr)_auto_1rem]"
                                onClick={() => {
                                  setSource({ kind: 'resume', run });
                                  go('details');
                                }}
                              >
                                <span
                                  className={ROW_THUMB}
                                  data-slot="row-thumb"
                                  aria-hidden="true"
                                >
                                  <Thumb />
                                </span>
                                <span className="overflow-hidden text-(length:--text-sm) font-semibold text-ellipsis whitespace-nowrap text-(--color-text)">
                                  {titleOf(run)}
                                </span>
                                {score != null && <Badge>{score}%</Badge>}
                                <span className="text-right text-(length:--text-xs) text-(--color-text-muted) max-[40rem]:hidden">
                                  {documentDate(run.created_at)}
                                </span>
                                <IconArrowRight size={16} />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      {shown.length === 0 && (
                        <p className="text-(length:--text-sm) text-(--color-text-muted)">
                          {m.composer_no_match()}
                        </p>
                      )}
                    </>
                  )
                ) : (
                  <Field>
                    <FieldLabel>{m.composer_posting()}</FieldLabel>
                    <Textarea
                      className="resize-y"
                      rows={9}
                      maxLength={MAX_POSTING_CHARS}
                      value={posting}
                      onChange={(e) => setPosting(e.target.value)}
                    />
                    <FieldDescription>
                      {m.composer_posting_hint()}
                    </FieldDescription>
                  </Field>
                )}
              </>
            )}

            {step === 'details' && source && (
              <div className="grid gap-(--space-4)">
                <div className="flex items-center gap-(--space-2) rounded-(--radius-md) bg-(--color-surface-2) px-(--space-3) py-(--space-2) text-(length:--text-sm) text-(--color-text)">
                  {source.kind === 'resume' ? (
                    <IconFileText size={16} />
                  ) : (
                    <IconBriefcase size={16} />
                  )}
                  <span>
                    {source.kind === 'resume'
                      ? m.composer_from_resume({ title: titleOf(source.run) })
                      : m.composer_from_posting()}
                  </span>
                  <button
                    type="button"
                    className="ms-auto cursor-pointer bg-transparent p-0 text-(--color-accent)"
                    onClick={() => go('source')}
                  >
                    {m.composer_change()}
                  </button>
                </div>

                <Field>
                  <FieldLabel>{m.composer_addressed()}</FieldLabel>
                  <Input
                    placeholder={m.composer_addressed_placeholder()}
                    maxLength={120}
                    value={recipient}
                    onChange={(e) => setRecipient(e.target.value)}
                  />
                  <FieldDescription>
                    {m.composer_addressed_hint()}
                  </FieldDescription>
                </Field>
                <Field>
                  <FieldLabel>{m.composer_lead()}</FieldLabel>
                  <Textarea
                    rows={3}
                    maxLength={600}
                    placeholder={m.composer_lead_placeholder()}
                    value={emphasis}
                    onChange={(e) => setEmphasis(e.target.value)}
                  />
                  <FieldDescription>{m.composer_lead_hint()}</FieldDescription>
                </Field>

                {error?.reason === 'profile' && (
                  <p
                    className="text-(length:--text-sm) text-(--color-danger)"
                    role="alert"
                  >
                    {rich(m.composer_err_profile, {
                      link: (
                        <Link to="/global-resume" onClick={onClose}>
                          {m.composer_add_profile()}
                        </Link>
                      ),
                    })}
                  </p>
                )}
                {/* The gate below says it better, once the count is re-read. */}
                {error?.reason === 'quota' && !blocked && (
                  <p
                    className="text-(length:--text-sm) text-(--color-danger)"
                    role="alert"
                  >
                    {rich(m.composer_err_quota, {
                      plans: (
                        <Link to="/upgrade" onClick={onClose}>
                          {m.plan_see_plans()}
                        </Link>
                      ),
                    })}
                  </p>
                )}
                {(error?.reason === 'failed' ||
                  error?.reason === 'limited') && (
                  <p
                    className={
                      error.reason === 'limited'
                        ? 'text-(length:--text-sm) text-(--color-warning-ink)'
                        : 'text-(length:--text-sm) text-(--color-danger)'
                    }
                    role="alert"
                  >
                    {error.reason === 'limited'
                      ? limitReached('cover_letter', error.retryAfterS)
                      : m.composer_err_failed()}
                  </p>
                )}
                <UsageGate
                  operation="cover_letter"
                  availability={availability}
                />
              </div>
            )}

            {step === 'writing' && (
              <div className="grid justify-items-center gap-(--space-3)">
                <div className="flex w-full min-w-0 justify-center rounded-(--radius-md) bg-[color-mix(in_oklab,var(--color-border)_32%,var(--color-surface))] p-(--space-6)">
                  <div
                    className="rounded-[2px] shadow-[0_0_0_1px_rgb(0_0_0/6%),0_2px_4px_rgb(0_0_0/10%),0_16px_32px_-8px_rgb(0_0_0/22%)] dark:shadow-[0_0_0_1px_rgb(255_255_255/12%),0_18px_36px_-10px_rgb(0_0_0/70%)] box-border flex min-h-[11in] w-[8.5in] flex-col gap-[14pt] bg-white p-[1in] [zoom:0.55]"
                    aria-hidden="true"
                  >
                    {[30, 22, 0, 94, 100, 88, 97, 64, 0, 91, 99, 72].map(
                      (width, i) => (
                        <span
                          key={i}
                          className="block h-[9pt] animate-letter-draft rounded-[4pt] bg-[linear-gradient(90deg,#eef0f3_25%,#e2e5ea_50%,#eef0f3_75%)] bg-size-[200%_100%] motion-reduce:animate-none"
                          style={{ width: `${width}%` }}
                        />
                      ),
                    )}
                  </div>
                </div>
                <p
                  className="text-(length:--text-sm) text-(--color-text-muted)"
                  role="status"
                >
                  {reading ? m.composer_reading() : m.composer_writing()}
                </p>
              </div>
            )}

            {step === 'letter' && result && (
              <>
                <LetterSheet letter={result.letter} date={result.created_at} />
                <p className="mt-(--space-3) mb-0 text-center text-(length:--text-xs) text-(--color-text-subtle)">
                  {m.composer_ai_note()}
                </p>
              </>
            )}
          </div>
        </DialogBody>
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
