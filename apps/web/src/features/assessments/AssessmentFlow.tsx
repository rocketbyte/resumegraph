import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useRefreshUsage } from '../billing/billingState.js';
import {
  ASSESSMENT_LANGUAGES,
  type AssessmentLanguage,
  type AssessmentResultView,
  type GradeAssessmentResponse,
  type SkillKind,
} from '@resumegraph/core';
import {
  AssessmentRequestError,
  type AssessmentFailure,
  type AssessmentsClient,
} from '../../api/assessments.js';
import { getLocale } from '../../paraglide/runtime.js';
import { AssessmentIntro } from './AssessmentIntro.js';
import { AssessmentResults } from './AssessmentResults.js';
import { TakeScreen, type TakePhase } from './TakeScreen.js';
import {
  clearTake,
  loadTake,
  saveTake,
  startTake,
  type TakeState,
} from './take.js';

/** How long new questions are waited for before the page says so. */
const PREPARE_PATIENCE_MS = 3 * 60_000;
/** Bounds on the service's Retry-After: it keeps polls cheap and the limit unspent. */
const POLL_MIN_S = 6;
const POLL_MAX_S = 30;

export interface TopicInfo {
  topic: string;
  kind: SkillKind;
  result: AssessmentResultView | null;
}

export type Prep =
  | { status: 'loading' }
  /** The topic's page, with nothing asked of the assessment service. */
  | { status: 'idle'; info: TopicInfo }
  | { status: 'building'; info: TopicInfo }
  | { status: 'timeout'; info: TopicInfo }
  | {
      status: 'failed';
      failure: AssessmentFailure;
      /** With `rate_limited`: seconds until it may be tried again. */
      retryAfterS?: number;
      info?: TopicInfo;
    };

type Take =
  | {
      phase: TakePhase;
      state: TakeState;
      retryAfterS?: number;
    }
  | { phase: 'results'; state: TakeState; graded: GradeAssessmentResponse };

const failureOf = (error: unknown): AssessmentFailure =>
  error instanceof AssessmentRequestError ? error.failure : 'unknown';
const retryAfterOf = (error: unknown): number | undefined =>
  error instanceof AssessmentRequestError ? error.retryAfterS : undefined;

const newAttemptId = () => crypto.randomUUID();

const appLanguage = (): AssessmentLanguage => {
  const locale = getLocale();
  return (ASSESSMENT_LANGUAGES as readonly string[]).includes(locale)
    ? (locale as AssessmentLanguage)
    : 'en';
};

/**
 * One topic's assessment (#146), outside the app's chrome like `/upgrade`:
 * its intro at `/assessments/:slug`, the take and its result at `…/take`.
 *
 * Opening a topic asks nothing of the assessment service. Start does (#148):
 * it shows the questions being built, then opens the take. The take lives in
 * session storage: a reload resumes it, timer and all, without asking again.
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
  const refreshUsage = useRefreshUsage();
  const [prep, setPrep] = useState<Prep>({ status: 'loading' });
  const [language, setLanguage] = useState(appLanguage);
  const [take, setTake] = useState<Take | null>(() => {
    const state = taking ? loadTake(slug) : null;
    return state && { phase: 'taking', state };
  });
  const run = useRef(0);
  const poll = useRef<ReturnType<typeof setTimeout>>(undefined);

  const load = useCallback(() => {
    const current = ++run.current;
    setPrep({ status: 'loading' });
    client
      .list()
      .then((list) => {
        if (current !== run.current) return;
        const found = list.topics.find((t) => t.slug === slug);
        setPrep(
          found
            ? {
                status: 'idle',
                info: {
                  topic: found.topic,
                  kind: found.kind,
                  result: found.result,
                },
              }
            : { status: 'failed', failure: 'not_found' },
        );
      })
      .catch((error: unknown) => {
        if (current !== run.current) return;
        setPrep({ status: 'failed', failure: failureOf(error) });
      });
  }, [client, slug]);

  useEffect(() => {
    load();
    return () => {
      run.current += 1;
      clearTimeout(poll.current);
    };
  }, [load]);

  /** Start: the questions are asked for here and nowhere else. */
  const start = (info: TopicInfo) => {
    clearTimeout(poll.current);
    const current = ++run.current;
    const since = Date.now();
    setPrep({ status: 'building', info });

    const ask = (jobId?: string) => {
      client
        .prepare(slug, language, jobId)
        .then((res) => {
          if (current !== run.current) return;
          const latest = { ...info, topic: res.topic, result: res.result };
          if (res.status === 'ready') {
            const saved = loadTake(slug);
            const state =
              saved?.paper.id === res.paper.id
                ? saved
                : startTake(res.paper, newAttemptId(), Date.now());
            saveTake(slug, state);
            setPrep({ status: 'idle', info: latest });
            setTake({ phase: 'taking', state });
            navigate(`/assessments/${slug}/take`);
            return;
          }
          if (Date.now() - since > PREPARE_PATIENCE_MS) {
            setPrep({ status: 'timeout', info: latest });
            return;
          }
          setPrep({ status: 'building', info: latest });
          const wait = Math.min(
            POLL_MAX_S,
            Math.max(POLL_MIN_S, res.retry_after_s),
          );
          poll.current = setTimeout(() => ask(res.job_id), wait * 1000);
        })
        .catch((error: unknown) => {
          if (current !== run.current) return;
          setPrep({
            status: 'failed',
            failure: failureOf(error),
            retryAfterS: retryAfterOf(error),
            info,
          });
        });
    };
    ask();
  };

  /* `/take` with no attempt in this tab: there is nothing to resume. */
  useEffect(() => {
    if (taking && !take) {
      navigate(`/assessments/${slug}`, { replace: true });
    }
  }, [taking, take, slug, navigate]);

  useEffect(() => {
    if (take?.phase === 'taking') saveTake(slug, take.state);
  }, [take, slug]);

  const setResult = (result: AssessmentResultView | null) =>
    setPrep((p) =>
      'info' in p && p.info ? { ...p, info: { ...p.info, result } } : p,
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
      refreshUsage();
      setResult(graded.result);
      setTake({ phase: 'results', state, graded });
    } catch (error) {
      /* The answers stay on screen and in storage; the same attempt id retries. */
      const failure = failureOf(error);
      setTake({
        phase:
          failure === 'expired' ||
          failure === 'quota' ||
          failure === 'rate_limited'
            ? failure
            : 'grade_failed',
        retryAfterS: retryAfterOf(error),
        state,
      });
    }
  };

  const toIntro = () => navigate(`/assessments/${slug}`);

  const info = 'info' in prep ? prep.info : undefined;

  const begin = () => {
    if (info) start(info);
    else load();
  };

  /* From a finished or expired take: back to the page, building the next set. */
  const startAgain = () => {
    clearTake(slug);
    setTake(null);
    toIntro();
    begin();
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
          onRetake={startAgain}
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
        retryAfterS={take.retryAfterS}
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

  /* Sent back to the topic's page by the effect above. */
  if (taking) return null;

  return (
    <AssessmentIntro
      client={client}
      slug={slug}
      prep={prep}
      language={language}
      onLanguage={setLanguage}
      onStart={begin}
      onRemoved={() => setResult(null)}
      onBack={() => navigate('/assessments')}
    />
  );
}
