import type { ApplicationStage } from '@resumegraph/core';
import type { ColumnId } from './board.js';

/**
 * One colour per stage, used everywhere a stage is shown — the board's column
 * dot, the stepper, the badges — so colour means the same thing on every
 * screen. Always beside the stage's name, never in place of it.
 */
export interface StageTone {
  /** A small solid mark: the column dot, a completed step. */
  dot: string;
  /** A soft badge: tinted background with readable text. */
  badge: string;
}

const tones: Record<ApplicationStage | ColumnId, StageTone> = {
  saved: {
    dot: 'bg-slate-400 dark:bg-slate-500',
    badge:
      'bg-slate-100 text-slate-700 dark:bg-slate-500/20 dark:text-slate-200',
  },
  applied: {
    dot: 'bg-sky-500',
    badge: 'bg-sky-100 text-sky-800 dark:bg-sky-500/20 dark:text-sky-200',
  },
  screening: {
    dot: 'bg-violet-500',
    badge:
      'bg-violet-100 text-violet-800 dark:bg-violet-500/20 dark:text-violet-200',
  },
  interviewing: {
    dot: 'bg-amber-500',
    badge:
      'bg-amber-100 text-amber-900 dark:bg-amber-500/20 dark:text-amber-200',
  },
  offer: {
    dot: 'bg-emerald-500',
    badge:
      'bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200',
  },
  accepted: {
    dot: 'bg-green-600',
    badge:
      'bg-green-100 text-green-800 dark:bg-green-500/20 dark:text-green-200',
  },
  rejected: {
    dot: 'bg-rose-500',
    badge: 'bg-rose-100 text-rose-800 dark:bg-rose-500/20 dark:text-rose-200',
  },
  withdrawn: {
    dot: 'bg-zinc-400',
    badge: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-200',
  },
  no_response: {
    dot: 'bg-zinc-400',
    badge: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-200',
  },
  closed: {
    dot: 'bg-zinc-400',
    badge: 'bg-zinc-100 text-zinc-700 dark:bg-zinc-500/20 dark:text-zinc-200',
  },
};

export const stageTone = (stage: ApplicationStage | ColumnId): StageTone =>
  tones[stage];
