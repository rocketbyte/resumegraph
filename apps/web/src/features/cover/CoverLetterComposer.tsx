import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  DEFAULT_TEMPLATE_ID,
  MAX_POSTING_CHARS,
  type Availability,
  type CoverLetterView,
  type LetterNotes,
  type RunSummary,
} from '@cvgs/core';
import { NoCareerProfileError, type CoverLetterClient } from '../../api.js';
import { documentDate, titleOf } from '../../documentTitle.js';
import {
  Badge,
  Button,
  Dialog,
  Field,
  Icon,
  Input,
  cx,
} from '../../ui/index.js';
import { TEMPLATE_THUMBS } from '../template/thumbnails.js';
import { UsageGate } from '../billing/UsageGate.js';
import { CopyLetterButton } from './CopyLetterButton.js';
import { DownloadLetterButton } from './DownloadLetterButton.js';
import { LetterSheet } from './LetterSheet.js';

type Step = 'source' | 'details' | 'writing' | 'letter';
type Tab = 'resume' | 'posting';
type Source =
  { kind: 'resume'; run: RunSummary } | { kind: 'posting'; text: string };

const STEPS = ['Source', 'Details', 'Letter'] as const;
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
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
        {tab === 'posting' && (
          <Button
            disabled={!posting.trim()}
            onClick={() => {
              setSource({ kind: 'posting', text: posting.trim() });
              go('details');
            }}
          >
            Continue
            <Icon name="arrow_forward" size={16} />
          </Button>
        )}
      </>
    ) : step === 'details' ? (
      <>
        <Button variant="secondary" onClick={() => go('source')}>
          <Icon name="arrow_back" size={16} />
          Back
        </Button>
        <Button disabled={blocked} onClick={() => void write()}>
          Write my letter
          <Icon name="sparkle" size={16} />
        </Button>
      </>
    ) : step === 'letter' && result ? (
      <>
        <CopyLetterButton letter={result} />
        <DownloadLetterButton letter={result} client={client} />
        <Button onClick={onClose}>Done</Button>
      </>
    ) : undefined;

  return (
    <Dialog
      open={open}
      onClose={step === 'writing' ? () => undefined : onClose}
      title={
        step === 'letter' && result
          ? (result.target_role ?? 'Your cover letter')
          : 'New cover letter'
      }
      size={index === 2 ? 'sheet' : 'wide'}
      closable={step !== 'writing'}
      footer={footer}
    >
      <ol className="composer-steps" aria-label="Steps">
        {STEPS.map((label, i) => (
          <li
            key={label}
            className={cx(
              'composer-steps__step',
              i < index && 'composer-steps__step--done',
              i === index && 'composer-steps__step--on',
            )}
            aria-current={i === index ? 'step' : undefined}
          >
            <span className="composer-steps__dot" aria-hidden="true">
              {i < index ? <Icon name="check" size={12} /> : i + 1}
            </span>
            {label}
          </li>
        ))}
      </ol>

      <div
        key={step}
        ref={stage}
        tabIndex={-1}
        className={cx('composer-stage', back && 'composer-stage--back')}
      >
        {step === 'source' && (
          <>
            <div
              className="composer-tabs"
              role="tablist"
              aria-label="Write it from"
            >
              {(
                [
                  ['resume', 'A tailored resume'],
                  ['posting', 'A job posting'],
                ] as const
              ).map(([value, label]) => (
                <button
                  key={value}
                  type="button"
                  role="tab"
                  aria-selected={tab === value}
                  className={cx(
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
                  No tailored resumes yet. Paste a job posting instead — or{' '}
                  <Link to="/resumes/new" onClick={onClose}>
                    tailor one first
                  </Link>
                  .
                </p>
              ) : (
                <>
                  {runs.length > FILTER_ABOVE && (
                    <Input
                      aria-label="Find a resume"
                      placeholder="Find a resume"
                      value={filter}
                      onChange={(e) => setFilter(e.target.value)}
                    />
                  )}
                  <ul className="composer-list">
                    {shown.map((run) => {
                      const Thumb =
                        TEMPLATE_THUMBS[run.template_id ?? DEFAULT_TEMPLATE_ID];
                      const score = run.match_score_after ?? run.match_score;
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
                            {score != null && (
                              <Badge tone="accent">{score}%</Badge>
                            )}
                            <span className="composer-list__date">
                              {documentDate(run.created_at)}
                            </span>
                            <Icon name="arrow_forward" size={16} />
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                  {shown.length === 0 && (
                    <p className="composer-empty">Nothing matches that.</p>
                  )}
                </>
              )
            ) : (
              <Field
                label="Job posting"
                hint="Paste the whole posting. The letter is written from your career profile — it never claims what your record does not show."
              >
                {({ id, describedBy }) => (
                  <textarea
                    id={id}
                    aria-describedby={describedBy}
                    className="ui-input composer-posting"
                    rows={9}
                    maxLength={MAX_POSTING_CHARS}
                    value={posting}
                    onChange={(e) => setPosting(e.target.value)}
                  />
                )}
              </Field>
            )}
          </>
        )}

        {step === 'details' && source && (
          <div className="composer-details">
            <div className="composer-chosen">
              <Icon
                name={source.kind === 'resume' ? 'description' : 'work'}
                size={16}
              />
              <span>
                {source.kind === 'resume'
                  ? `From ${titleOf(source.run)}`
                  : 'From the posting you pasted'}
              </span>
              <button
                type="button"
                className="composer-chosen__change"
                onClick={() => go('source')}
              >
                Change
              </button>
            </div>

            <Field label="Addressed to" hint="Optional — a name, or a team.">
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  placeholder="e.g. Dana Ruiz, Hiring Manager"
                  maxLength={120}
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                />
              )}
            </Field>
            <Field
              label="Anything to lead with?"
              hint="Optional. Notes choose the emphasis; they never add claims your record doesn’t support."
            >
              {({ id, describedBy }) => (
                <textarea
                  id={id}
                  aria-describedby={describedBy}
                  className="ui-input"
                  rows={3}
                  maxLength={600}
                  placeholder="e.g. my on-call leadership"
                  value={emphasis}
                  onChange={(e) => setEmphasis(e.target.value)}
                />
              )}
            </Field>

            {error === 'profile' && (
              <p className="composer-error" role="alert">
                A letter from a posting is written from your career profile, and
                yours is empty.{' '}
                <Link to="/global-resume" onClick={onClose}>
                  Add to your career profile
                </Link>{' '}
                or choose a tailored resume.
              </p>
            )}
            {error === 'failed' && (
              <p className="composer-error" role="alert">
                The letter couldn’t be written. Nothing was used from your
                allowance — try again.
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
              {reading ? 'Reading the posting…' : 'Writing your letter…'}
            </p>
          </div>
        )}

        {step === 'letter' && result && (
          <LetterSheet letter={result.letter} date={result.created_at} />
        )}
      </div>
    </Dialog>
  );
}
