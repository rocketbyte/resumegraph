import {
  CLOSED_STAGES,
  PIPELINE_STAGES,
  isClosedStage,
  type ApplicationStage,
  type ApplicationSummary,
  type ClosedStage,
  type PipelineStage,
} from '@resumegraph/core';

/**
 * The board's columns: the pipeline from Applied on, then one column for every
 * closed stage. Saved is a list of roles not yet applied to — it lives in the
 * List view, not on the board.
 */
export type ColumnId = Exclude<PipelineStage, 'saved'> | 'closed';

export const BOARD_COLUMNS: readonly ColumnId[] = [
  ...PIPELINE_STAGES.filter(
    (stage): stage is Exclude<PipelineStage, 'saved'> => stage !== 'saved',
  ),
  'closed',
];

/** The column a stage sits in; `null` for Saved, which has none. */
export const columnOf = (stage: ApplicationStage): ColumnId | null =>
  stage === 'saved'
    ? null
    : isClosedStage(stage)
      ? 'closed'
      : (stage as ColumnId);

export type Board = Record<ColumnId, ApplicationSummary[]>;

/** Group into columns, each newest activity first. */
export function groupForBoard(items: readonly ApplicationSummary[]): Board {
  const board = Object.fromEntries(
    BOARD_COLUMNS.map((c) => [c, [] as ApplicationSummary[]]),
  ) as Board;
  for (const item of items) {
    const column = columnOf(item.stage);
    if (column) board[column].push(item);
  }
  for (const column of BOARD_COLUMNS) {
    board[column].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
  }
  return board;
}

const DAY = 86_400_000;

/** Whole days since the application entered its current stage. */
export function daysInStage(item: ApplicationSummary, now: Date): number {
  const entered = item.stage_history.at(-1)?.at ?? item.created_at;
  return Math.max(0, Math.floor((now.getTime() - Date.parse(entered)) / DAY));
}

/** Gone quiet: fourteen days in Applied or Screening is when a follow-up is due. */
export const QUIET_AFTER_DAYS = 14;

export function isQuiet(item: ApplicationSummary, now: Date): boolean {
  return (
    (item.stage === 'applied' || item.stage === 'screening') &&
    daysInStage(item, now) >= QUIET_AFTER_DAYS
  );
}

/** Role, company and tags, case- and accent-insensitive. */
export function matchesSearch(
  item: ApplicationSummary,
  query: string,
): boolean {
  const fold = (s: string) =>
    s
      .normalize('NFD')
      .replace(/\p{Diacritic}/gu, '')
      .toLowerCase();
  const q = fold(query.trim());
  if (!q) return true;
  return [item.title, item.company, ...item.tags].some((field) =>
    fold(field).includes(q),
  );
}

/**
 * The figure a card shows: the candidate's ask when they recorded one — it is
 * the number that differs per application — else the posted range.
 */
export type SalaryFigure =
  | { kind: 'asked'; amount: number; currency: string }
  | { kind: 'range'; min?: number; max?: number; currency: string };

export function salaryFigure(item: ApplicationSummary): SalaryFigure | null {
  const c = item.compensation;
  if (!c) return null;
  if (c.asked !== undefined) {
    return { kind: 'asked', amount: c.asked, currency: c.currency };
  }
  if (c.posted_min === undefined && c.posted_max === undefined) return null;
  return {
    kind: 'range',
    min: c.posted_min,
    max: c.posted_max,
    currency: c.currency,
  };
}

/** Where a card dropped on a column lands. Closed asks which closed stage. */
export function stageForDrop(column: ColumnId): PipelineStage | null {
  return column === 'closed' ? null : column;
}

export const CLOSED_REASONS: readonly ClosedStage[] = CLOSED_STAGES;
