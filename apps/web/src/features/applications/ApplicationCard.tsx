import type { CSSProperties } from 'react';
import { useDraggable } from '@dnd-kit/core';
import {
  CLOSED_STAGES,
  PIPELINE_STAGES,
  isClosedStage,
  type ApplicationStage,
  type ApplicationSummary,
} from '@resumegraph/core';
import { ItemMenu, ItemMenuItem } from '../../components/ItemMenu.js';
import {
  IconArrowRight,
  IconBell,
  IconClock,
  IconFileText,
  IconFlag,
  IconGripVertical,
  IconMail,
  IconMapPin,
  IconPencil,
} from '@tabler/icons-react';
import {
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from '@/components/ui/dropdown-menu';
import { m } from '../../i18n/index.js';
import { NextRoundChip } from '../interviews/nextRounds.js';
import { useDueApplications } from '../reminders/upNext.js';
import {
  daysInStage,
  isQuiet,
  monogram,
  monogramHue,
  salaryFigure,
} from './board.js';
import { salaryText, stageLabel, workModeLabel } from './labels.js';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

/** Something on this application is overdue or due today (#127). */
function DueMarker({ applicationId }: { applicationId: string }) {
  if (!useDueApplications().has(applicationId)) return null;
  return (
    <span className="inline-flex items-center gap-1 rounded-md whitespace-nowrap bg-amber-100 px-1.5 py-0.5 text-xs font-medium text-amber-900 dark:bg-amber-400/15 dark:text-amber-200">
      <IconBell className="size-3.5" aria-hidden="true" />
      {m.upnext_due_marker()}
    </span>
  );
}

export const APPLICATION_CARD =
  'relative flex flex-none flex-col gap-(--space-2) rounded-(--radius-md) border border-(--color-border) bg-(--color-surface) p-(--space-3) shadow-(--shadow-sm)';

/** How many resumes and letters an application holds, as two small glyphs. */
export function DocumentGlyphs({
  documents,
}: {
  documents: ApplicationSummary['documents'];
}) {
  const resumes = documents.filter((d) => d.kind === 'resume').length;
  const letters = documents.length - resumes;
  if (documents.length === 0) return null;
  return (
    <span
      role="img"
      aria-label={m.track_docs_glyph({ resumes, letters })}
      className="inline-flex items-center gap-1.5 text-xs text-muted-foreground tabular-nums"
    >
      {resumes > 0 && (
        <span className="inline-flex items-center gap-0.5">
          <IconFileText className="size-3.5" aria-hidden="true" />
          {resumes > 1 && resumes}
        </span>
      )}
      {letters > 0 && (
        <span className="inline-flex items-center gap-0.5">
          <IconMail className="size-3.5" aria-hidden="true" />
          {letters > 1 && letters}
        </span>
      )}
    </span>
  );
}

export interface CardActions {
  onEdit: (item: ApplicationSummary) => void;
  onMove: (item: ApplicationSummary, stage: ApplicationStage) => void;
  onArchive: (item: ApplicationSummary, archived: boolean) => Promise<void>;
  onDelete: (item: ApplicationSummary) => Promise<void>;
}

interface CardFaceProps extends CardActions {
  item: ApplicationSummary;
  now: Date;
  /** Present on the board; absent where the card cannot be dragged. */
  handle?: {
    ref: (node: HTMLElement | null) => void;
    props: Record<string, unknown>;
  };
}

/** What a card shows. Rendered on the board and again under the pointer while dragging. */
export function CardFace({ item, now, handle, ...actions }: CardFaceProps) {
  const days = daysInStage(item, now);
  const quiet = isQuiet(item, now);
  const salary = salaryFigure(item);
  const where = [
    item.location,
    item.work_mode && workModeLabel(item.work_mode),
  ].filter(Boolean);

  return (
    <>
      <div className="flex items-start gap-(--space-2)">
        <span
          className="inline-flex size-8 flex-none items-center justify-center rounded-(--radius-sm) bg-[hsl(var(--mono-hue)_70%_92%)] text-(length:--text-sm) font-bold text-[hsl(var(--mono-hue)_45%_30%)] dark:bg-[hsl(var(--mono-hue)_35%_22%)] dark:text-[hsl(var(--mono-hue)_70%_82%)]"
          style={{ '--mono-hue': monogramHue(item.company) } as CSSProperties}
          aria-hidden="true"
        >
          {monogram(item.company)}
        </span>
        <div className="flex min-w-0 flex-1 flex-col">
          <button
            type="button"
            className="cursor-pointer bg-transparent p-0 text-left leading-(--leading-snug) font-semibold wrap-anywhere text-(--color-text) hover:text-(--color-accent) focus-visible:rounded-[4px] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[color-mix(in_oklab,var(--ring)_55%,transparent)]"
            onClick={() => actions.onEdit(item)}
          >
            {item.title}
          </button>
          <span className="text-(length:--text-sm) wrap-anywhere text-(--color-text-muted)">
            {item.company}
          </span>
        </div>
        <ItemMenu
          title={item.title}
          label={m.track_menu_label()}
          archived={Boolean(item.archived_at)}
          onArchive={(archived) => actions.onArchive(item, archived)}
          deleteNotice={m.track_delete_notice()}
          onDelete={() => actions.onDelete(item)}
        >
          {() => (
            <>
              <ItemMenuItem
                icon={IconPencil}
                onSelect={() => actions.onEdit(item)}
              >
                {m.track_edit()}
              </ItemMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuGroup>
                <DropdownMenuLabel>{m.track_move_to()}</DropdownMenuLabel>
                {[...PIPELINE_STAGES, ...CLOSED_STAGES]
                  .filter((stage) => stage !== item.stage)
                  .map((stage) => (
                    <DropdownMenuItem
                      key={stage}
                      aria-label={`${m.track_move_to()} ${stageLabel(stage)}`}
                      onClick={() => actions.onMove(item, stage)}
                    >
                      <IconArrowRight />
                      {stageLabel(stage)}
                    </DropdownMenuItem>
                  ))}
              </DropdownMenuGroup>
            </>
          )}
        </ItemMenu>
      </div>

      {(where.length > 0 || salary) && (
        <div className="flex flex-wrap gap-x-(--space-3) gap-y-(--space-1) text-(length:--text-xs) text-(--color-text-muted)">
          {where.length > 0 && (
            <span className="inline-flex items-center gap-(--space-1)">
              <IconMapPin size={14} />
              {where.join(' · ')}
            </span>
          )}
          {salary && (
            <span className="font-semibold text-(--color-text)">
              {salaryText(salary)}
            </span>
          )}
        </div>
      )}

      <div className="flex min-h-7 flex-wrap items-center gap-(--space-2) text-(length:--text-xs) text-(--color-text-subtle)">
        {isClosedStage(item.stage) && (
          <Badge
            variant={item.stage === 'rejected' ? 'destructive' : 'secondary'}
          >
            {stageLabel(item.stage)}
          </Badge>
        )}
        <span
          className={cn(
            'inline-flex items-center gap-(--space-1)',
            quiet && 'font-semibold text-(--color-warning-ink)',
          )}
          title={quiet ? m.track_quiet({ days }) : undefined}
        >
          {quiet ? <IconFlag size={14} /> : <IconClock size={14} />}
          <span aria-hidden="true">
            {days === 0 ? m.track_days_today() : m.track_days_short({ days })}
          </span>
          <span className="sr-only">
            {quiet
              ? m.track_quiet({ days })
              : days === 0
                ? m.track_days_today_long()
                : m.track_days_long({ days })}
          </span>
        </span>
        {item.interest !== undefined && (
          <span
            className="tracking-[1px] text-(--amber-500)"
            aria-label={m.track_interest({ value: item.interest })}
          >
            {'★'.repeat(item.interest)}
          </span>
        )}
        <NextRoundChip applicationId={item.id} />
        <DueMarker applicationId={item.id} />
        <DocumentGlyphs documents={item.documents} />
        {handle && (
          <button
            type="button"
            className="ms-auto inline-flex size-[28px] cursor-grab items-center justify-center rounded-(--radius-sm) bg-transparent p-0 text-(--color-text-subtle) hover:bg-(--color-surface-2) hover:text-(--color-text) focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-(--color-focus-ring)"
            ref={handle.ref}
            data-drag-handle=""
            aria-label={`${m.track_move_to()}: ${item.title}, ${item.company}`}
            {...handle.props}
          >
            <IconGripVertical size={18} />
          </button>
        )}
      </div>
    </>
  );
}

/** A card on the board: dragged by its body with a pointer, by its handle with a keyboard. */
export function ApplicationCard(
  props: Omit<CardFaceProps, 'handle'> & { draggable: boolean },
) {
  const { draggable, ...face } = props;
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, isDragging } =
    useDraggable({
      id: props.item.id,
      data: { item: props.item },
      disabled: !draggable,
    });

  return (
    <article
      ref={setNodeRef}
      className={cn(
        APPLICATION_CARD,
        isDragging && 'opacity-40',
        draggable &&
          'cursor-grab touch-manipulation hover:border-(--color-border-strong) max-[719px]:cursor-auto',
      )}
      {...(draggable ? listeners : {})}
    >
      <CardFace
        {...face}
        handle={
          draggable
            ? { ref: setActivatorNodeRef, props: { ...attributes } }
            : undefined
        }
      />
    </article>
  );
}
