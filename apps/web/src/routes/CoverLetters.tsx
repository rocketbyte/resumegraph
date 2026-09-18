import { useEffect, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { CoverLetter, CoverLetterSummary, RunSummary } from '@cvgs/core';
import {
  createCoverLetterClient,
  createResumeClient,
  type CoverLetterClient,
  type ResumeClient,
} from '../api.js';
import {
  Alert,
  Button,
  Card,
  EmptyState,
  GlassPanel,
  Icon,
  LoadingState,
  Spinner,
} from '../ui/index.js';
import {
  useAvailability,
  useRefreshUsage,
} from '../features/billing/BillingProvider.js';
import { UsageGate } from '../features/billing/UsageGate.js';
import { LetterView } from '../features/cover/LetterView.js';
import { documentDate, titleOf } from '../documentTitle.js';
import '../features/cover/cover.css';

export interface CoverLettersProps {
  /** Injectable for tests; default to the real fetch-backed clients. */
  coverClient?: CoverLetterClient;
  resumeClient?: ResumeClient;
}

/** Cover letters: generate one from a tailored resume, list saved ones, view. */
export function CoverLetters({ coverClient, resumeClient }: CoverLettersProps) {
  const [cover] = useState(() => coverClient ?? createCoverLetterClient());
  const [resumes] = useState(() => resumeClient ?? createResumeClient());

  /*
   * The screen can be ARRIVED AT about one résumé.
   *
   * A library card asks for a letter for the job it is for, which is the only
   * moment a candidate has that job in mind. The alternative was landing here
   * and re-finding it in a select of every résumé they own — the same act they
   * had just performed by choosing a card.
   *
   * `?run=` preselects; `?letter=` opens one already written. Neither
   * GENERATES: writing a letter is a billable call, and a link that spends an
   * allowance on arrival is one a candidate can follow by accident, from a
   * back button or a shared URL.
   */
  const [params] = useSearchParams();
  const wantedRun = params.get('run') ?? '';
  const wantedLetter = params.get('letter');

  const [runs, setRuns] = useState<RunSummary[]>([]);
  const [letters, setLetters] = useState<CoverLetterSummary[] | null>(null);
  const [selectedRun, setSelectedRun] = useState(wantedRun);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState('');
  const [current, setCurrent] = useState<CoverLetter | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    void resumes
      .listRuns()
      .then((r) => alive && setRuns(r.filter((x) => x.status === 'done')))
      .catch(() => undefined);
    void cover
      .listCoverLetters()
      .then((l) => alive && setLetters(l))
      .catch(() => alive && setLetters([]));
    return () => {
      alive = false;
    };
  }, [cover, resumes]);

  const available = useAvailability('run');
  const refreshUsage = useRefreshUsage();

  async function generate() {
    if (!selectedRun || busy || available?.allowed === false) return;
    setBusy(true);
    setError(null);
    setProgress('');
    setCurrent(null);
    try {
      const view = await cover.generateCoverLetter(selectedRun, (d) =>
        setProgress((p) => p + d),
      );
      setCurrent(view.letter);
      setLetters((l) => [
        {
          id: view.id,
          run_id: view.run_id,
          created_at: view.created_at,
          target_role: view.target_role,
        },
        ...(l ?? []),
      ]);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Generation failed.');
    } finally {
      setBusy(false);
      refreshUsage();
    }
  }

  /*
   * Opening the letter the URL named, once.
   *
   * A ref rather than a dependency on `current`: fetching sets `current`, and an
   * effect that watched it would re-run and re-fetch. It is also what makes
   * closing a letter stick — without it, arriving with `?letter=` would reopen
   * whatever the candidate had just dismissed.
   */
  const opened = useRef(false);
  useEffect(() => {
    if (!wantedLetter || opened.current) return;
    opened.current = true;
    void open(wantedLetter);
    // `open` is declared below and is stable for the life of this screen.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wantedLetter]);

  async function open(id: string) {
    setError(null);
    try {
      const view = await cover.getCoverLetter(id);
      setCurrent(view.letter);
    } catch {
      setError('Couldn’t load that cover letter.');
    }
  }

  return (
    <div className="section">
      <header className="section__head">
        <h1>Cover letters</h1>
        <p className="muted">
          Grounded in one of your tailored resumes and the answers you confirmed
          — never invented.
        </p>
      </header>

      <GlassPanel className="cover-panel">
        <h2 className="aside-card__title">
          <Icon name="mail" size={16} />
          Generate from a resume
        </h2>
        {runs.length === 0 ? (
          <p className="muted">
            Tailor a resume first — cover letters are grounded in one of your
            tailored resumes.
          </p>
        ) : (
          <div className="cover-generate">
            <label className="ui-field__label" htmlFor="cover-run">
              Tailored resume
            </label>
            <select
              id="cover-run"
              className="ui-input"
              value={selectedRun}
              onChange={(e) => setSelectedRun(e.target.value)}
            >
              <option value="">Choose a resume…</option>
              {runs.map((r) => (
                <option key={r.run_id} value={r.run_id}>
                  {/* The app's one answer to what a document is called. This
                      used to derive its own, which named a résumé started from
                      a blank page "Tailored resume" in a picker whose whole job
                      is telling documents apart. */}
                  {titleOf(r)} — {documentDate(r.created_at)}
                </option>
              ))}
            </select>
            <Button
              onClick={() => void generate()}
              disabled={!selectedRun || busy || available?.allowed === false}
              loading={busy}
            >
              Generate cover letter
              <Icon name="arrow_forward" size={18} />
            </Button>
          </div>
        )}
        <UsageGate operation="run" availability={available} />
        {busy && (
          <div className="stack" aria-live="polite">
            <p className="muted">
              <Spinner /> Writing your cover letter…
            </p>
            {progress && <pre className="progress">{progress}</pre>}
          </div>
        )}
        {error && <Alert tone="danger">{error}</Alert>}
      </GlassPanel>

      {current && <LetterView letter={current} />}

      {/*
        The wait replaces the card rather than sitting inside it, so it centres
        where every other page's does. Nested in the card it centred on the
        card instead — correct in its own terms, and inconsistent with the rest
        of the app for no reason a candidate could see.
      */}
      {letters === null ? (
        <LoadingState label="Loading your cover letters" />
      ) : (
        <Card>
          <h2>Your cover letters</h2>
          {letters.length === 0 ? (
            <EmptyState icon="mail" title="No cover letters yet">
              Open one of your resumes and write a letter for the same job — it
              uses what you already told us, so there is nothing to fill in
              again.
            </EmptyState>
          ) : (
            <ul className="cover-list">
              {letters.map((l) => (
                <li key={l.id}>
                  <button
                    type="button"
                    className="cover-list__item"
                    onClick={() => void open(l.id)}
                  >
                    <strong>{l.target_role ?? 'Cover letter'}</strong>
                    <span className="muted">
                      {new Date(l.created_at).toLocaleDateString()}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}
    </div>
  );
}
