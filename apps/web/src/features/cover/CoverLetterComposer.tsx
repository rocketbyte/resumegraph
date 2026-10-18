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
import { NoCareerProfileError, type CoverLetterClient } from '../../api.js';
import { documentDate, titleOf } from '../../documentTitle.js';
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
  availability: Availability | null;
  /** Told once a letter is written and saved. */
  onWritten: (letter: CoverLetterView) => void;
}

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
  availability,
  onWritten,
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
  const [error, setError] = useState<'profile' | 'failed' | null>(null);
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
      setError(e instanceof NoCareerProfileError ? 'profile' : 'failed');
      setBack(true);
      setStep('details');
    }
  }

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
          <ol className="composer-steps" aria-label={m.composer_steps()}>
            {STEPS.map((label, i) => (
              <li
                key={i}
                className={cn(
                  'composer-steps__step',
                  i < index && 'composer-steps__step--done',
                  i === index && 'composer-steps__step--on',
                )}
                aria-current={i === index ? 'step' : undefined}
              >
                <span className="composer-steps__dot" aria-hidden="true">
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
            className={cn('composer-stage', back && 'composer-stage--back')}
          >
            {step === 'source' && (
              <>
                <div
                  className="composer-tabs"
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
                        'composer-tabs__tab',
                        tab === value && 'composer-tabs__tab--on',
                      )}
                      onClick={() => setTab(value)}
                    >
                      {label}
                    </button>
                  ))}
                </div>

                {tab === 'resume' ? (
                  runs.length === 0 ? (
                    <p className="composer-empty">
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
                      <ul className="composer-list">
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
                                className="composer-list__row"
                                onClick={() => {
                                  setSource({ kind: 'resume', run });
                                  go('details');
                                }}
                              >
                                <span
                                  className="library-row__thumb"
                                  aria-hidden="true"
                                >
                                  <Thumb />
                                </span>
                                <span className="composer-list__title">
                                  {titleOf(run)}
                                </span>
                                {score != null && <Badge>{score}%</Badge>}
                                <span className="composer-list__date">
                                  {documentDate(run.created_at)}
                                </span>
                                <IconArrowRight size={16} />
                              </button>
                            </li>
                          );
                        })}
                      </ul>
                      {shown.length === 0 && (
                        <p className="composer-empty">
                          {m.composer_no_match()}
                        </p>
                      )}
                    </>
                  )
                ) : (
                  <Field>
                    <FieldLabel>{m.composer_posting()}</FieldLabel>
                    <Textarea
                      className="composer-posting"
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
              <div className="composer-details">
                <div className="composer-chosen">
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
                    className="composer-chosen__change"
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

                {error === 'profile' && (
                  <p className="composer-error" role="alert">
                    {rich(m.composer_err_profile, {
                      link: (
                        <Link to="/global-resume" onClick={onClose}>
                          {m.composer_add_profile()}
                        </Link>
                      ),
                    })}
                  </p>
                )}
                {error === 'failed' && (
                  <p className="composer-error" role="alert">
                    {m.composer_err_failed()}
                  </p>
                )}
                <UsageGate operation="run" availability={availability} />
              </div>
            )}

            {step === 'writing' && (
              <div className="composer-writing">
                <div className="letter-sheet-frame">
                  <div
                    className="letter-sheet-page letter-sheet--draft"
                    aria-hidden="true"
                  >
                    {[30, 22, 0, 94, 100, 88, 97, 64, 0, 91, 99, 72].map(
                      (width, i) => (
                        <span
                          key={i}
                          className="letter-sheet__bar"
                          style={{ width: `${width}%` }}
                        />
                      ),
                    )}
                  </div>
                </div>
                <p className="composer-writing__status" role="status">
                  {reading ? m.composer_reading() : m.composer_writing()}
                </p>
              </div>
            )}

            {step === 'letter' && result && (
              <>
                <LetterSheet letter={result.letter} date={result.created_at} />
                <p className="composer-ai-note">{m.composer_ai_note()}</p>
              </>
            )}
          </div>
        </DialogBody>
        <DialogFooter>{footer}</DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
