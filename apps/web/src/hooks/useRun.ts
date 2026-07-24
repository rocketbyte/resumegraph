import { useCallback, useRef, useState } from 'react';
import {
  UnauthorizedError,
  type Question,
  type ResumeIntakeRequest,
  type TailoredResume,
} from '@cvgs/core';
import type { TailorClient } from '../api.js';

export type Phase =
  | 'intake'
  | 'analyzing'
  | 'interview'
  | 'writing'
  | 'review'
  | 'error';

export interface UseRun {
  phase: Phase;
  questions: Question[];
  currentQuestion: Question | null;
  cursor: number;
  progress: string;
  matchScore: number | null;
  result: TailoredResume | null;
  error: string | null;
  signedOut: boolean;
  start(resume: ResumeIntakeRequest, jobText: string): Promise<void>;
  answer(text: string): void;
}

/** The tailoring flow state machine, driven by an injected client. */
export function useRun(client: TailorClient): UseRun {
  const [phase, setPhase] = useState<Phase>('intake');
  const [questions, setQuestions] = useState<Question[]>([]);
  const [cursor, setCursor] = useState(0);
  const [progress, setProgress] = useState('');
  const [matchScore, setMatchScore] = useState<number | null>(null);
  const [result, setResult] = useState<TailoredResume | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [signedOut, setSignedOut] = useState(false);
  const runId = useRef<string | null>(null);
  const answers = useRef<Record<string, string>>({});

  const fail = useCallback((e: unknown) => {
    if (e instanceof UnauthorizedError) setSignedOut(true);
    setError(e instanceof Error ? e.message : String(e));
    setPhase('error');
  }, []);

  const submit = useCallback(
    async (collected: Record<string, string>) => {
      setPhase('writing');
      setProgress('');
      try {
        const tailored = await client.submitAnswers(
          runId.current as string,
          {
            answers: Object.entries(collected).map(([requirement_id, answer]) => ({
              requirement_id,
              answer,
            })),
          },
          (delta) => setProgress((p) => p + delta),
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
    async (resume: ResumeIntakeRequest, jobText: string) => {
      setPhase('analyzing');
      setError(null);
      setSignedOut(false);
      try {
        const intake = await client.intakeResume(resume);
        const { job_text } = await client.intakeJob({ job_text: jobText });
        const run = await client.createRun({
          resume_text: intake.resume_text,
          job_text,
        });
        runId.current = run.run_id;
        answers.current = {};
        setMatchScore(run.match_score);
        setQuestions(run.questions);
        setCursor(0);
        if (run.questions.length === 0) {
          await submit({});
        } else {
          setPhase('interview');
        }
      } catch (e) {
        fail(e);
      }
    },
    [client, fail, submit],
  );

  const answer = useCallback(
    (text: string) => {
      const q = questions[cursor];
      if (!q) return;
      answers.current = { ...answers.current, [q.requirement_id]: text };
      if (cursor + 1 < questions.length) {
        setCursor(cursor + 1);
      } else {
        void submit(answers.current);
      }
    },
    [questions, cursor, submit],
  );

  return {
    phase,
    questions,
    currentQuestion: questions[cursor] ?? null,
    cursor,
    progress,
    matchScore,
    result,
    error,
    signedOut,
    start,
    answer,
  };
}
