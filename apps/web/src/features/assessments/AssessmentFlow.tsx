import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import type {
  AssessmentPaper,
  AssessmentResultView,
  GradeAssessmentResponse,
} from '@resumegraph/core';
import {
  AssessmentRequestError,
  type AssessmentFailure,
  type AssessmentsClient,
} from '../../api/assessments.js';
import { AssessmentIntro } from './AssessmentIntro.js';
import { AssessmentResults } from './AssessmentResults.js';
import { TakeScreen } from './TakeScreen.js';
import {
  clearTake,
  loadTake,
  saveTake,
  startTake,
  type TakeState,
} from './take.js';

/** How long a topic's first generation is waited for before the page says so. */
const PREPARE_PATIENCE_MS = 3 * 60_000;
/** Bounds on the service's Retry-After: it keeps polls cheap and the limit unspent. */
const POLL_MIN_S = 6;
const POLL_MAX_S = 30;

export type Prep =
  | { status: 'loading' }
  | { status: 'pending'; topic: string; result: AssessmentResultView | null }
  | {
      status: 'ready';
      topic: string;
      paper: AssessmentPaper;
      result: AssessmentResultView | null;
    }
  | { status: 'timeout'; topic: string; result: AssessmentResultView | null }
  | { status: 'failed'; failure: AssessmentFailure };

type Take =
  | {
      phase: 'taking' | 'grading' | 'grade_failed' | 'expired';
      state: TakeState;
    }
  | { phase: 'results'; state: TakeState; graded: GradeAssessmentResponse };

const failureOf = (error: unknown): AssessmentFailure =>
  error instanceof AssessmentRequestError ? error.failure : 'unknown';

const newAttemptId = () => crypto.randomUUID();

/**
 * One topic's assessment (#146), outside the app's chrome like `/upgrade`:
 * its intro at `/assessments/:slug`, the take and its result at `…/take`.
 *
 * The questions are fetched once, when the topic opens, so Start is instant
 * and a first-time topic is generated while its intro is being read. The take
 * lives in session storage: a reload resumes it, timer and all.
 */
export function AssessmentFlow({
  client,
  slug,
  taking,
}: {
  client: AssessmentsClient;
  slug: string;
  taking: boolean;
}) {
  const navigate = useNavigate();
  const [prep, setPrep] = useState<Prep>({ status: 'loading' });
  const [take, setTake] = useState<Take | null>(null);
  const attempt = useRef(0);
  const poll = useRef<ReturnType<typeof setTimeout>>(undefined);

  const prepare = useCallback(() => {
    clearTimeout(poll.current);
    const run = ++attempt.current;
    const since = Date.now();
    setPrep({ status: 'loading' });

    const ask = (jobId?: string) => {
      client
        .prepare(slug, jobId)
        .then((res) => {
          if (run !== attempt.current) return;
          if (res.status === 'ready') {
            setPrep({
              status: 'ready',
              topic: res.topic,
              paper: res.paper,
              result: res.result,
            });
            return;
          }
          if (Date.now() - since > PREPARE_PATIENCE_MS) {
            setPrep({
              status: 'timeout',
              topic: res.topic,
              result: res.result,
            });
            return;
          }
          setPrep({ status: 'pending', topic: res.topic, result: res.result });
          const wait = Math.min(
            POLL_MAX_S,
            Math.max(POLL_MIN_S, res.retry_after_s),
          );
          poll.current = setTimeout(() => ask(res.job_id), wait * 1000);
        })
        .catch((error: unknown) => {
          if (run !== attempt.current) return;
          setPrep({ status: 'failed', failure: failureOf(error) });
        });
    };
    ask();
    return () => {
      attempt.current += 1;
      clearTimeout(poll.current);
    };
  }, [client, slug]);
  useEffect(prepare, [prepare]);

  /* On `/take` with questions in hand: resume this paper's attempt, or begin one. */
  const paper = prep.status === 'ready' ? prep.paper : null;
  useEffect(() => {
    if (!taking || !paper) return;
    setTake((current) => {
      if (current && current.state.paper.id === paper.id) return current;
      const state =
        loadTake(slug, paper.id) ??
        startTake(paper, newAttemptId(), Date.now());
      return { phase: 'taking', state };
    });
  }, [taking, paper, slug]);

  useEffect(() => {
    if (take?.phase === 'taking') saveTake(slug, take.state);
  }, [take, slug]);

  const setResult = (result: AssessmentResultView | null) =>
    setPrep((p) =>
      p.status === 'ready' || p.status === 'pending' || p.status === 'timeout'
        ? { ...p, result }
        : p,
    );

  const grade = async (state: TakeState) => {
    setTake({ phase: 'grading', state });
    try {
      const graded = await client.grade({
        slug,
        assessment_id: state.paper.id,
        attempt_id: state.attempt_id,
        answers: state.answers,
        duration_s: Math.round((Date.now() - state.started_at) / 1000),
      });
      clearTake(slug);
      setResult(graded.result);
      setTake({ phase: 'results', state, graded });
    } catch (error) {
      /* The answers stay on screen and in storage; the same attempt id retries. */
      setTake({
        phase: failureOf(error) === 'expired' ? 'expired' : 'grade_failed',
        state,
      });
    }
  };

  const toIntro = () => navigate(`/assessments/${slug}`);

  /* An expired paper is gone at the service: the intro fetches a fresh set. */
  const startAgain = () => {
    clearTake(slug);
    setTake(null);
    prepare();
    toIntro();
  };

  if (taking && take) {
    if (take.phase === 'results') {
      return (
        <AssessmentResults
          client={client}
          slug={slug}
          paper={take.state.paper}
          graded={take.graded}
          onPublished={setResult}
          onRetake={() => {
            const state = startTake(
              take.state.paper,
              newAttemptId(),
              Date.now(),
            );
            setTake({ phase: 'taking', state });
          }}
          onBackToTopic={() => {
            setTake(null);
            toIntro();
          }}
          onDone={() => navigate('/assessments')}
        />
      );
    }
    return (
      <TakeScreen
        state={take.state}
        phase={take.phase}
        onChange={(state) => setTake({ phase: 'taking', state })}
        onFinish={(state) => void grade(state)}
        onLeave={() => {
          clearTake(slug);
          setTake(null);
          toIntro();
        }}
        onStartAgain={startAgain}
      />
    );
  }

  /* The attempt is being set up on this render's effect. */
  if (taking && paper) return null;

  return (
    <AssessmentIntro
      client={client}
      slug={slug}
      prep={prep}
      /* Opening `/take` with no questions yet lands here until they arrive. */
      onStart={() => navigate(`/assessments/${slug}/take`)}
      onRetry={prepare}
      onRemoved={() => setResult(null)}
      onBack={() => navigate('/assessments')}
    />
  );
}
