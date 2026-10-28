import type {
  AssessmentAnswer,
  AssessmentPaper,
  AssessmentQuestion,
} from '@resumegraph/core';

/**
 * One attempt at a topic (#146), as a pure reducer: which question is shown,
 * what has been answered, and when the attempt began. Kept in the tab's
 * session storage, so a reload resumes the same attempt with its timer.
 */
export interface TakeState {
  attempt_id: string;
  paper: AssessmentPaper;
  index: number;
  answers: AssessmentAnswer[];
  /** Epoch ms; the timer counts up from here, across reloads. */
  started_at: number;
}

export type TakeAction =
  | { type: 'answer'; value: AssessmentAnswer }
  | { type: 'next' }
  | { type: 'back' }
  /** Jump to a question already reached, from the progress strip. */
  | { type: 'goto'; index: number };

export function startTake(
  paper: AssessmentPaper,
  attempt_id: string,
  now: number,
): TakeState {
  return {
    attempt_id,
    paper,
    index: 0,
    answers: paper.questions.map(() => null),
    started_at: now,
  };
}

/** Whether a question's answer lets the candidate move on. */
export function isAnswered(answer: AssessmentAnswer): boolean {
  return Array.isArray(answer) ? answer.length > 0 : answer !== null;
}

export function takeReducer(state: TakeState, action: TakeAction): TakeState {
  const last = state.paper.questions.length - 1;
  switch (action.type) {
    case 'answer': {
      const answers = state.answers.slice();
      answers[state.index] = action.value;
      return { ...state, answers };
    }
    case 'next':
      return state.index < last ? { ...state, index: state.index + 1 } : state;
    case 'back':
      return state.index > 0 ? { ...state, index: state.index - 1 } : state;
    case 'goto':
      return action.index >= 0 &&
        action.index <= last &&
        action.index <= furthest(state)
        ? { ...state, index: action.index }
        : state;
  }
}

/** The furthest question the candidate may open: past every answered one. */
export function furthest(state: TakeState): number {
  const first = state.answers.findIndex((a) => !isAnswered(a));
  return Math.max(state.index, first === -1 ? state.answers.length - 1 : first);
}

export const currentQuestion = (state: TakeState): AssessmentQuestion =>
  state.paper.questions[state.index];

const storageKey = (slug: string) => `rg.assessment.${slug}`;

/** The attempt in progress for a topic, when it is for this paper. */
export function loadTake(slug: string, paperId: string): TakeState | null {
  try {
    const raw = sessionStorage.getItem(storageKey(slug));
    if (!raw) return null;
    const saved = JSON.parse(raw) as TakeState;
    if (
      saved.paper?.id !== paperId ||
      saved.answers?.length !== saved.paper.questions.length
    ) {
      return null;
    }
    return saved;
  } catch {
    return null;
  }
}

export function saveTake(slug: string, state: TakeState): void {
  try {
    sessionStorage.setItem(storageKey(slug), JSON.stringify(state));
  } catch {
    /* storage blocked: a reload starts over, which is the honest failure */
  }
}

export function clearTake(slug: string): void {
  try {
    sessionStorage.removeItem(storageKey(slug));
  } catch {
    /* nothing to clear */
  }
}

/** `m:ss`, or `h:mm:ss` past an hour. */
export function formatElapsed(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(m).padStart(2, '0')}:${ss}` : `${m}:${ss}`;
}
