import { useMemo } from 'react';
import {
  IconArrowsSort,
  IconChevronDown,
  IconChevronUp,
} from '@tabler/icons-react';
import type { ApplicationSummary } from '@resumegraph/core';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { cn } from '@/lib/utils';
import { formatDate, m } from '../../i18n/index.js';
import { salaryFigure } from './board.js';
import { salaryText, stageLabel } from './labels.js';
import { DocumentGlyphs } from './ApplicationCard.js';
import { stageTone } from './stageTone.js';
import { NextRoundChip } from '../interviews/nextRounds.js';

export type ListSort =
  'role' | 'stage' | 'applied' | 'posted' | 'asked' | 'activity';
export type SortDir = 'asc' | 'desc';

const STAGE_ORDER = [
  'saved',
  'applied',
  'screening',
  'interviewing',
  'offer',
  'accepted',
  'rejected',
  'withdrawn',
  'no_response',
];

/**
 * The order of two rows under a sort. Salaries compare only within a currency
 * and period; a row with no value sorts last whichever way the column runs.
 */
export function compareRows(
  a: ApplicationSummary,
  b: ApplicationSummary,
  sort: ListSort,
  dir: SortDir,
): number {
  const key = (item: ApplicationSummary): string | number | undefined => {
    const c = item.compensation;
    switch (sort) {
      case 'role':
        return `${item.title} ${item.company}`.toLocaleLowerCase();
      case 'stage':
        return STAGE_ORDER.indexOf(item.stage);
      case 'applied':
        return item.applied_at;
      case 'posted':
        return c && (c.posted_max ?? c.posted_min) !== undefined
          ? `${c.currency}${c.period}${String(c.posted_max ?? c.posted_min).padStart(12, '0')}`
          : undefined;
      case 'asked':
        return c?.asked !== undefined
          ? `${c.currency}${c.period}${String(c.asked).padStart(12, '0')}`
          : undefined;
      case 'activity':
        return item.updated_at;
    }
  };
  const ka = key(a);
  const kb = key(b);
  if (ka === undefined && kb === undefined) return 0;
  if (ka === undefined) return 1;
  if (kb === undefined) return -1;
  const order = ka < kb ? -1 : ka > kb ? 1 : 0;
  return dir === 'asc' ? order : -order;
}

export interface ApplicationListProps {
  items: ApplicationSummary[];
  sort: ListSort;
  dir: SortDir;
  onSort: (sort: ListSort, dir: SortDir) => void;
  onOpen: (item: ApplicationSummary) => void;
}

/** Every application as a row: for the search with sixty of them. */
export function ApplicationList({
  items,
  sort,
  dir,
  onSort,
  onOpen,
}: ApplicationListProps) {
  const rows = useMemo(
    () => [...items].sort((a, b) => compareRows(a, b, sort, dir)),
    [items, sort, dir],
  );

  const head = (column: ListSort, label: string, className?: string) => {
    const active = sort === column;
    const Arrow = !active
      ? IconArrowsSort
      : dir === 'asc'
        ? IconChevronUp
        : IconChevronDown;
    return (
      <TableHead
        className={className}
        aria-sort={
          active ? (dir === 'asc' ? 'ascending' : 'descending') : 'none'
        }
      >
        <button
          type="button"
          className="inline-flex items-center gap-1 rounded-sm font-medium outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() =>
            onSort(column, active && dir === 'desc' ? 'asc' : 'desc')
          }
        >
          {label}
          <Arrow className={cn('size-3.5', !active && 'opacity-40')} />
        </button>
      </TableHead>
    );
  };

  return (
    <div className="overflow-hidden rounded-xl border">
      <Table>
        <TableHeader className="bg-muted/50">
          <TableRow>
            {head('role', m.track_col_role(), 'w-[34%] min-w-48')}
            {head('stage', m.track_col_stage())}
            {head('applied', m.track_col_applied(), 'hidden md:table-cell')}
            {head('posted', m.track_col_posted(), 'hidden lg:table-cell')}
            {head('asked', m.track_col_asked(), 'hidden lg:table-cell')}
            {head('activity', m.track_col_activity(), 'hidden md:table-cell')}
          </TableRow>
        </TableHeader>
        <TableBody>
          {rows.map((item) => {
            const figure = salaryFigure({
              ...item,
              compensation: item.compensation && {
                ...item.compensation,
                asked: undefined,
              },
            });
            const asked = item.compensation?.asked;
            return (
              <TableRow
                key={item.id}
                className="cursor-pointer"
                onClick={() => onOpen(item)}
              >
                <TableCell className="whitespace-normal">
                  <button
                    type="button"
                    className="grid text-left outline-none focus-visible:underline"
                    aria-label={m.track_open_details({
                      title: item.title,
                      company: item.company,
                    })}
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpen(item);
                    }}
                  >
                    <span className="truncate font-medium">{item.title}</span>
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
                      {item.company}
                      <DocumentGlyphs documents={item.documents} />
                      <NextRoundChip applicationId={item.id} />
                    </span>
                  </button>
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      'inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium',
                      stageTone(item.stage).badge,
                    )}
                  >
                    {stageLabel(item.stage)}
                  </span>
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">
                  {item.applied_at ? formatDate(item.applied_at) : '—'}
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  {figure ? salaryText(figure) : '—'}
                </TableCell>
                <TableCell className="hidden lg:table-cell">
                  {asked !== undefined && item.compensation
                    ? salaryText({
                        kind: 'range',
                        min: asked,
                        currency: item.compensation.currency,
                      })
                    : '—'}
                </TableCell>
                <TableCell className="hidden text-muted-foreground md:table-cell">
                  {formatDate(item.updated_at)}
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}
