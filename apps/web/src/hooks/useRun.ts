import { useCallback, useMemo, useRef, useState } from 'react';
import {
  UnauthorizedError,
  type AnswerAttribution,
  type JobSummary,
  type RequirementView,
  type Question,
  type ResumeIntakeRequest,
  type RunView,
  type TailoredResume,
} from '@resumegraph/core';
import {
  RunFailedError,
  ServiceBusyError,
  TooManyAttemptsError,
  type TailorClient,
} from '../api.js';
import { m } from '../i18n/index.js';
import { limitReached } from '../relativeTime.js';

/** A reason the run cannot go on, worded for the candidate. */
class RunRefusal extends Error {}

export type Phase =
  'intake' | 'analyzing' | 'interview' | 'writing' | 'review' | 'error';

/** One completed exchange in the interview transcript. */
/** One answer as the interview collected it: the words, and where they happened. */
export interface GivenAnswer {
  answer: string;
  attribution?: AnswerAttribution;
}

export interface AnsweredPair {
  question: Question;
  answer: string;
  /** The role the candidate placed this answer at, when they placed it. */
  attribution?: AnswerAttribution;
  /** 0-based position in the question set, for the "Question N of M" label. */
  index: number;
}

export interface UseRun {
  phase: Phase;
  questions: Question[];
  currentQuestion: Question | null;
  cursor: number;
  /** Everything answered so far, in order — the chat transcript's history. */
  answeredPairs: AnsweredPair[];
  /** The analyzed target job, when the run's response carried one. */
  job: JobSummary | null;
  /**
   * Every requirement of the posting with the evidence the analysis gave it
   * (#139), when the response carried them; empty for a resumed run.
   */
  requirements: RequirementView[];
  /**
   * The resume text the intake extracted for this run, when it was given a
   * document — already in the browser, kept so the analysis can show it.
   * `null` when tailoring from the career record.
   */
  sourceText: string | null;
  /**
   * The writer's output so far, as streamed: the resume's JSON, growing. Starts
   * over when the writer does.
   */
  progress: string;
  /** The ORIGINAL resume's match, from `gap_analyst`. */
  matchScore: number | null;
  /**
   * The TAILORED resume's match, once the writer stream reports it (#27).
   * Held beside `matchScore` rather than replacing it: the review shows the
   * movement between the two, which is the thing the candidate came for.
   */
  matchScoreAfter: number | null;
  result: TailoredResume | null;
  /**
   * The run this flow created, once it exists. Exposed so the review step can
   * link to the run's own designer (#29); the ref beside it stays the source
   * for in-flight request URLs.
   */
  runId: string | null;
  error: string | null;
  signedOut: boolean;
  start(
    resume: ResumeIntakeRequest | null,
    jobText: string,
    application?: { id: string; edited: boolean },
  ): Promise<void>;
  /**
   * Pick up a run whose interview was never finished.
   *
   * The questions come back from the server; the ANSWERS do not, because none
   * were stored — the interview posts one batch at the end, so a run left
   * mid-way has nothing saved to restore. What is recovered is the run itself:
   * the posting is still analyzed, the questions still derived, and the
   * allowance already spent is not spent again.
   */
  resume(runId: string): Promise<void>;
  /** After a failure on a run that exists: resume it from the failed step. */
  retry(): void;
  /** Whether `retry` has a run to resume. */
  canRetry: boolean;
  answer(text: string, attribution?: AnswerAttribution): void;
  /**
   * Return to the previous question. Its answer is kept in `given`, so the
   * card can show it again, and answering it once more overwrites it.
   */
  back(): void;
  /**
   * Pass on the current question: "I don't have this experience". Any answer
   * it held is dropped, so it is not sent; the last question submits as an
   * answer would. The writer then leaves that requirement uncovered.
   */
  skip(): void;
  /** Write now with what has been answered — nothing, from the analysis. */
  writeNow(): void;
  /** Every answer collected so far, keyed by requirement id. */
  given: Readonly<Record<string, GivenAnswer>>;
}

/** The tailoring flow state machine, driven by an injected client. */
export function useRun(client: TailorClient): UseRun {
  const [phase, setPhase] = useState<Phase>('intake');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [cursor, setCursor] = useState(0);
  const [progress, setProgress] = useState('');
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [matchScoreAfter, setMatchScoreAfter] = useState<number | null>(null);
  const [job, setJob] = useState<JobSummary | null>(null);
  const [requirements, setRequirements] = useState<RequirementView[]>([]);
  const [sourceText, setSourceText] = useState<string | null>(null);
  const [result, setResult] = useState<TailoredResume | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const runId = useRef<string | null>(null);
  const [runIdValue, setRunIdValue] = useState<string | null>(null);
  /**
   * Answers are STATE, not a ref: the transcript renders them, and a ref
   * mutation is invisible to React, so the chat would not repaint when an
   * answer lands. The submit path still reads a plain record and still posts
   * ONE batch — the wire contract is unchanged.
   */
  const [answers, setAnswers] = useState<Record<string, GivenAnswer>>({});
  /**
   * Set while the run being answered already HAS a resume. A failed rewrite of
   * one leaves it as it was and stores nothing, so the answers to send again
   * are the ones kept here (`sent`), not ones the server holds.
   */
  const followUp = useRef<{ sent?: Record<string, GivenAnswer> } | null>(null);

  const fail = useCallback((e: unknown, reference?: string) => {
    if (e instanceof UnauthorizedError) setSignedOut(true);
    // Transport failures carry developer text ("stream failed: 502"); only a
    // refusal this hook words itself is fit to show as it is.
    const reason =
      e instanceof RunRefusal
        ? e.message
        : e instanceof TooManyAttemptsError
          ? limitReached(followUp.current ? 'rewrite' : 'resume', e.retryAfterS)
          : e instanceof ServiceBusyError ||
              (e instanceof RunFailedError && e.busy)
            ? m.run_err_busy()
            : followUp.current
              ? m.run_err_rewrite()
              : m.run_err_generic();
    const message = followUp.current
      ? `${reason} ${m.run_err_unchanged()}`
      : reason;
    // The report's reference, when there is one, is what support asks for.
    setError(
      reference ? `${message} ${m.error_reference({ reference })}` : message,
    );
    setPhase('error');
  }, []);

  const submit = useCallback(
    async (collected: Record<string, GivenAnswer>) => {
      setPhase('writing');
      setProgress('');
      if (followUp.current) followUp.current.sent = collected;
      try {
        const tailored = await client.submitAnswers(
          runId.current as string,
          {
            answers: Object.entries(collected).map(
              ([requirement_id, given]) => ({
                requirement_id,
                answer: given.answer,
                ...(given.attribution
                  ? { attribution: given.attribution }
                  : {}),
              }),
            ),
          },
          (delta) => setProgress((p) => p + delta),
          setMatchScoreAfter,
          () => setProgress(''),
        );
        setResult(tailored);
        setPhase('review');
      } catch (e) {
        fail(e);
      }
    },
    [client, fail],
  );

  const start = useCallback(
    async (
      resume: ResumeIntakeRequest | null,
      jobText: string,
      /** Tailoring for a tracked application (#125); `edited` when the posting was changed here. */
      application?: { id: string; edited: boolean },
    ) => {
      followUp.current = null;
      setPhase('analyzing');
      setError(null);
      setSignedOut(false);
      try {
        /*
         * No document means tailor from the record. The client does not fetch
         * it and post it back: the server already holds it, and shipping a
         * resume out to the browser and in again would widen PII exposure to
         * buy nothing.
         */
        const intake = resume ? await client.intakeResume(resume) : null;
        setSourceText(intake?.resume_text ?? null);
        setRequirements([]);
        /* The application's own posting is not sent back: the server reads it. */
        const job_text =
          application && !application.edited
            ? undefined
            : (await client.intakeJob({ job_text: jobText })).job_text;
        const run = await client.createRun({
          ...(intake ? { resume_text: intake.resume_text } : {}),
          ...(job_text !== undefined && { job_text }),
          ...(application && { application_id: application.id }),
        });
        runId.current = run.run_id;
        setRunIdValue(run.run_id);
        setAnswers({});
        setMatchScore(run.match_score);
        // A new run has no tailored resume yet; carrying the last one's score
        // over would label this resume with another's result.
        setMatchScoreAfter(null);
        setJob(run.job ?? null);
        setRequirements(run.requirements ?? []);
        setQuestions(run.questions);
        setCursor(0);
        if (run.questions.length === 0) {
          await submit({});
        } else {
          setPhase('interview');
        }
      } catch (e) {
        // The run was created before its analysis failed: keep it, so the
        // candidate can retry it rather than start over.
        if (e instanceof RunFailedError) {
          runId.current = e.runId;
          setRunIdValue(e.runId);
          fail(e, e.reference);
          return;
        }
        fail(e);
      }
    },
    [client, fail, submit],
  );

  /*
   * A failed run, resumed from the step that failed — with nothing asked of
   * the candidate again. The server holds the resume, the posting and every
   * answer; the app only says "go". If the retry fails too, the run's new
   * failure is read back so its reference can be shown.
   */
  const retryFailed = useCallback(
    async (id: string, view: RunView) => {
      runId.current = id;
      setRunIdValue(id);
      setAnswers({});
      setCursor(0);
      setMatchScore(view.match_score ?? null);
      setMatchScoreAfter(null);
      setJob(view.job ?? null);
      try {
        if (view.failure?.step === 'write') {
          setPhase('writing');
          setProgress('');
          const tailored = await client.retryWrite(
            id,
            (delta) => setProgress((p) => p + delta),
            setMatchScoreAfter,
            () => setProgress(''),
          );
          setResult(tailored);
          setPhase('review');
          return;
        }
        const run = await client.retryAnalysis(id);
        setMatchScore(run.match_score);
        setJob(run.job ?? null);
        setQuestions(run.questions);
        if (run.questions.length === 0) {
          await submit({});
        } else {
          setPhase('interview');
        }
      } catch (e) {
        const after = await client.getRun(id).catch(() => null);
        fail(e, after?.failure?.reference);
      }
    },
    [client, fail, submit],
  );

  const resume = useCallback(
    async (id: string) => {
      followUp.current = null;
      setPhase('analyzing');
      setError(null);
      setSignedOut(false);
      try {
        const view = await client.getRun(id);
        if (view.status === 'failed') {
          await retryFailed(id, view);
          return;
        }
        /*
         * QUESTIONS decide this, not status.
         *
         * It used to require `awaiting_answers`, which was the same test while
         * questions only ever existed mid-interview. A finished resume can now
         * carry follow-ups too — gaps the writer reported and nobody was asked
         * about — and they are answered through this same step, because it is
         * the same act: telling the product something it could not find.
         *
         * A run with no questions is still refused. Still analyzing, or
         * finished with nothing left to ask, land here, and pretending
         * otherwise would strand the candidate on an empty step. A FAILED run
         * is not refused: it is retried, above.
         */
        if (!view.questions?.length) {
          throw new RunRefusal(m.run_err_no_questions());
        }
        runId.current = id;
        setRunIdValue(id);
        setAnswers({});
        setCursor(0);
        followUp.current = view.status === 'done' ? {} : null;
        setMatchScore(view.match_score ?? null);
        /* The score this resume already reached, kept: a follow-up improves an
           existing document, so blanking it would report the run as if it had
           never produced one. */
        setMatchScoreAfter(view.match_score_after ?? null);
        setJob(view.job ?? null);
        setQuestions(view.questions);
        setPhase('interview');
      } catch (e) {
        fail(e);
      }
    },
    [client, fail, retryFailed],
  );

  const answer = useCallback(
    (text: string, attribution?: AnswerAttribution) => {
      const q = questions[cursor];
      if (!q) return;
      const collected = {
        ...answers,
        [q.requirement_id]: { answer: text, attribution },
      };
      setAnswers(collected);
      if (cursor + 1 < questions.length) {
        setCursor(cursor + 1);
      } else {
        void submit(collected);
      }
    },
    [questions, cursor, answers, submit],
  );

  const back = useCallback(() => setCursor((c) => Math.max(0, c - 1)), []);

  const skip = useCallback(() => {
    const q = questions[cursor];
    if (!q) return;
    const kept = Object.fromEntries(
      Object.entries(answers).filter(([id]) => id !== q.requirement_id),
    );
    setAnswers(kept);
    if (cursor + 1 < questions.length) {
      setCursor(cursor + 1);
    } else {
      void submit(kept);
    }
  }, [questions, cursor, answers, submit]);

  const writeNow = useCallback(() => {
    void submit(answers);
  }, [answers, submit]);

  // The transcript: every question the candidate has already moved past, with
  // the answer they gave. Derived from the cursor, so it cannot drift from the
  // question order the server sent.
  const answeredPairs = useMemo<AnsweredPair[]>(
    () =>
      questions.slice(0, cursor).map((question, index) => ({
        question,
        answer: answers[question.requirement_id]?.answer ?? '',
        attribution: answers[question.requirement_id]?.attribution,
        index,
      })),
    [questions, cursor, answers],
  );

  /*
   * A follow-up that failed: send the same answers again — unless the first
   * attempt did succeed and only the connection was lost, which the run shows
   * by no longer asking any of them.
   */
  const resend = useCallback(
    async (id: string, sent: Record<string, GivenAnswer>) => {
      setPhase('analyzing');
      setError(null);
      try {
        const view = await client.getRun(id);
        const asked = new Set(view.questions?.map((q) => q.requirement_id));
        const answered = Object.keys(sent);
        if (
          view.status === 'done' &&
          view.result &&
          answered.length > 0 &&
          !answered.some((requirement) => asked.has(requirement))
        ) {
          setResult(view.result);
          setMatchScoreAfter(view.match_score_after ?? null);
          setPhase('review');
          return;
        }
        await submit(sent);
      } catch (e) {
        fail(e);
      }
    },
    [client, fail, submit],
  );

  const retry = useCallback(() => {
    const id = runId.current;
    if (!id) return;
    const sent = followUp.current?.sent;
    void (sent ? resend(id, sent) : resume(id));
  }, [resend, resume]);

  return {
    phase,
    questions,
    currentQuestion: questions[cursor] ?? null,
    cursor,
    answeredPairs,
    job,
    requirements,
    sourceText,
    progress,
    matchScore,
    matchScoreAfter,
    result,
    runId: runIdValue,
    error,
    signedOut,
    start,
    resume,
    retry,
    canRetry: phase === 'error' && !signedOut && runIdValue !== null,
    answer,
    back,
    skip,
    writeNow,
    given: answers,
  };
}
