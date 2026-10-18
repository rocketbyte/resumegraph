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
import '@/components/card.css';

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
      <div className="app-card__head">
        <span
          className="app-card__mono"
          style={{ '--mono-hue': monogramHue(item.company) } as CSSProperties}
          aria-hidden="true"
        >
          {monogram(item.company)}
        </span>
        <div className="app-card__id">
          <button
            type="button"
            className="app-card__title"
            onClick={() => actions.onEdit(item)}
          >
            {item.title}
          </button>
          <span className="app-card__company">{item.company}</span>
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
        <div className="app-card__meta">
          {where.length > 0 && (
            <span className="app-card__where">
              <IconMapPin size={14} />
              {where.join(' · ')}
            </span>
          )}
          {salary && (
            <span className="app-card__salary">{salaryText(salary)}</span>
          )}
        </div>
      )}

      <div className="app-card__foot">
        {isClosedStage(item.stage) && (
          <Badge
            variant={item.stage === 'rejected' ? 'destructive' : 'secondary'}
          >
            {stageLabel(item.stage)}
          </Badge>
        )}
        <span
          className={cn('app-card__days', quiet && 'app-card__days--quiet')}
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
            className="app-card__interest"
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
            className="app-card__handle"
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
        'ui-card app-card',
        isDragging && 'app-card--placeholder',
        draggable && 'app-card--draggable',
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
