import { useEffect, useMemo, useState } from 'react';
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  pointerWithin,
  rectIntersection,
  useDroppable,
  useSensor,
  useSensors,
  type Announcements,
  type CollisionDetection,
  type DragEndEvent,
  type DragStartEvent,
  type KeyboardCoordinateGetter,
} from '@dnd-kit/core';
import type {
  ApplicationStage,
  ApplicationSummary,
  ClosedStage,
} from '@resumegraph/core';
import { m } from '../../i18n/index.js';
import {
  BOARD_COLUMNS,
  CLOSED_REASONS,
  columnOf,
  groupForBoard,
  stageForDrop,
  type ColumnId,
} from './board.js';
import {
  ApplicationCard,
  CardFace,
  type CardActions,
} from './ApplicationCard.js';
import { stageTone } from './stageTone.js';
import { stageLabel } from './labels.js';
import { cn } from '@/lib/utils';
import { IconSelector } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

/**
 * The keyboard lifts a card only from its handle. Without this, Enter on the
 * card's title or its menu would bubble to the card and pick it up instead of
 * pressing the control the candidate is on.
 */
class HandleKeyboardSensor extends KeyboardSensor {
  static override activators = [
    {
      eventName: 'onKeyDown' as const,
      handler: (
        event: React.KeyboardEvent,
        options: Parameters<
          (typeof KeyboardSensor.activators)[0]['handler']
        >[1],
        context: Parameters<
          (typeof KeyboardSensor.activators)[0]['handler']
        >[2],
      ) =>
        (event.target as HTMLElement).hasAttribute('data-drag-handle') &&
        KeyboardSensor.activators[0].handler(event, options, context),
    },
  ];
}

/** Left and right jump a whole column; up and down are not a move on this board. */
const columnCoordinates: KeyboardCoordinateGetter = (
  event,
  { context: { active, over, droppableRects, collisionRect } },
) => {
  if (event.code !== 'ArrowRight' && event.code !== 'ArrowLeft') return;
  event.preventDefault();
  const item = active?.data.current?.['item'] as ApplicationSummary | undefined;
  const from =
    (over?.id as ColumnId | undefined) ?? (item && columnOf(item.stage));
  const index = BOARD_COLUMNS.indexOf(from ?? 'saved');
  const next =
    BOARD_COLUMNS[
      Math.min(
        BOARD_COLUMNS.length - 1,
        Math.max(0, index + (event.code === 'ArrowRight' ? 1 : -1)),
      )
    ];
  const rect = droppableRects.get(next);
  if (!rect || !collisionRect) return;
  return {
    x: rect.left + rect.width / 2 - collisionRect.width / 2,
    y: rect.top + 48,
  };
};

/** The pointer decides where a pointer drop lands; the nearest column decides for a keyboard. */
const collision: CollisionDetection = (args) => {
  if (!args.pointerCoordinates) return closestCenter(args);
  const within = pointerWithin(args);
  return within.length > 0 ? within : rectIntersection(args);
};

function useNarrow(query = '(max-width: 719px)') {
  const [narrow, setNarrow] = useState(
    () => typeof matchMedia === 'function' && matchMedia(query).matches,
  );
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const list = matchMedia(query);
    const change = () => setNarrow(list.matches);
    list.addEventListener('change', change);
    return () => list.removeEventListener('change', change);
  }, [query]);
  return narrow;
}

function Column({
  id,
  items,
  children,
  collapsed,
  onToggle,
}: {
  id: ColumnId;
  items: ApplicationSummary[];
  children: React.ReactNode;
  collapsed?: boolean;
  onToggle?: () => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const label = m.track_column_label({
    stage: stageLabel(id),
    count: items.length,
  });

  if (collapsed) {
    return (
      <section
        id={`app-col-${id}`}
        ref={setNodeRef}
        className={cn('app-col app-col--collapsed', isOver && 'app-col--over')}
        aria-label={label}
      >
        <button
          type="button"
          className="app-col__expand"
          aria-expanded="false"
          onClick={onToggle}
          title={m.track_closed_show()}
        >
          <IconSelector size={18} />
          <span className="app-col__vertical">{stageLabel(id)}</span>
          <span className="app-col__count">{items.length}</span>
          <span className="sr-only">{m.track_closed_show()}</span>
        </button>
      </section>
    );
  }

  return (
    <section
      id={`app-col-${id}`}
      className={cn('app-col', isOver && 'app-col--over')}
      data-stage={id}
      aria-label={label}
    >
      <header className="app-col__head">
        <span
          className={cn('size-2 shrink-0 rounded-full', stageTone(id).dot)}
          aria-hidden="true"
        />
        <h2 className="app-col__name">{stageLabel(id)}</h2>
        <span className="app-col__count" aria-hidden="true">
          {items.length}
        </span>
        {onToggle && (
          <button
            type="button"
            className="app-col__collapse"
            aria-expanded="true"
            aria-label={m.track_closed_hide()}
            title={m.track_closed_hide()}
            onClick={onToggle}
          >
            <IconSelector size={16} />
          </button>
        )}
      </header>
      <div ref={setNodeRef} className="app-col__body">
        {children}
        {items.length === 0 && (
          <p className="app-col__empty">{m.track_column_empty()}</p>
        )}
      </div>
    </section>
  );
}

export interface ApplicationBoardProps extends CardActions {
  items: ApplicationSummary[];
  now?: Date;
}

/**
 * One column per pipeline stage and one for everything closed. A card moves by
 * pointer or touch from its body, by keyboard from its handle, or from its
 * menu — the only way on a phone, where dragging is off and the columns scroll
 * sideways one at a time.
 */
export function ApplicationBoard({
  items,
  now = new Date(),
  ...actions
}: ApplicationBoardProps) {
  const board = useMemo(() => groupForBoard(items), [items]);
  const narrow = useNarrow();
  const [closedOpen, setClosedOpen] = useState(false);
  const [dragging, setDragging] = useState<ApplicationSummary | null>(null);
  const [closing, setClosing] = useState<ApplicationSummary | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, {
      activationConstraint: { delay: 200, tolerance: 6 },
    }),
    useSensor(HandleKeyboardSensor, { coordinateGetter: columnCoordinates }),
  );

  const titleOf = (id: string | number) => {
    const item = items.find((i) => i.id === id);
    return item ? `${item.title}, ${item.company}` : '';
  };
  const announcements: Announcements = {
    onDragStart: ({ active }) =>
      m.track_dnd_picked({ title: titleOf(active.id) }),
    /* Silent over the card's own column, so "picked up" is not talked over. */
    onDragOver: ({ active, over }) => {
      const item = items.find((i) => i.id === active.id);
      if (!over || (item && over.id === columnOf(item.stage))) return undefined;
      return m.track_dnd_over({
        title: titleOf(active.id),
        stage: stageLabel(over.id as ColumnId),
      });
    },
    onDragEnd: ({ active, over }) =>
      over
        ? m.track_dnd_dropped({
            title: titleOf(active.id),
            stage: stageLabel(over.id as ColumnId),
          })
        : m.track_dnd_cancelled({ title: titleOf(active.id) }),
    onDragCancel: ({ active }) =>
      m.track_dnd_cancelled({ title: titleOf(active.id) }),
  };

  function start(event: DragStartEvent) {
    setDragging(
      (event.active.data.current?.['item'] as ApplicationSummary) ?? null,
    );
  }

  function end(event: DragEndEvent) {
    setDragging(null);
    const item = event.active.data.current?.['item'] as
      ApplicationSummary | undefined;
    const target = event.over?.id as ColumnId | undefined;
    if (!item || !target || target === columnOf(item.stage)) return;
    const stage = stageForDrop(target);
    if (stage) actions.onMove(item, stage);
    else setClosing(item);
  }

  function chooseReason(stage: ClosedStage) {
    if (closing) actions.onMove(closing, stage as ApplicationStage);
    setClosing(null);
  }

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
      onDragStart={start}
      onDragEnd={end}
      onDragCancel={() => setDragging(null)}
      accessibility={{
        announcements,
        screenReaderInstructions: { draggable: m.track_dnd_instructions() },
      }}
    >
      {narrow && (
        /* On a phone the columns are swiped one at a time; this says which
           stages there are and jumps straight to one. */
        <nav
          aria-label={m.track_stage_control()}
          className="-mx-1 mb-3 flex gap-1.5 overflow-x-auto px-1 pb-1"
        >
          {BOARD_COLUMNS.map((id) => (
            <button
              key={id}
              type="button"
              className="inline-flex shrink-0 items-center gap-1.5 rounded-full border bg-background px-3 py-1 text-xs font-medium"
              onClick={() => {
                if (id === 'closed') setClosedOpen(true);
                document.getElementById(`app-col-${id}`)?.scrollIntoView({
                  behavior: 'smooth',
                  inline: 'start',
                  block: 'nearest',
                });
              }}
            >
              <span
                aria-hidden="true"
                className={cn('size-1.5 rounded-full', stageTone(id).dot)}
              />
              {stageLabel(id)}
              <span className="text-muted-foreground">{board[id].length}</span>
            </button>
          ))}
        </nav>
      )}
      <div
        className={cn('app-board', closedOpen && 'app-board--closed-open')}
        role="region"
        aria-label={m.track_board_label()}
      >
        {BOARD_COLUMNS.map((id) => (
          <Column
            key={id}
            id={id}
            items={board[id]}
            collapsed={id === 'closed' && !closedOpen}
            onToggle={
              id === 'closed' ? () => setClosedOpen((v) => !v) : undefined
            }
          >
            {board[id].map((item) => (
              <ApplicationCard
                key={item.id}
                item={item}
                now={now}
                draggable={!narrow}
                {...actions}
              />
            ))}
          </Column>
        ))}
      </div>

      <DragOverlay dropAnimation={null}>
        {dragging && (
          <article className="ui-card app-card app-card--overlay">
            <CardFace item={dragging} now={now} {...actions} />
          </article>
        )}
      </DragOverlay>

      <Dialog
        open={closing !== null}
        onOpenChange={(next) => {
          if (!next) setClosing(null);
        }}
      >
        <DialogContent showCloseButton={false} closeLabel={m.common_close()}>
          <DialogHeader>
            <DialogTitle>{m.track_close_title()}</DialogTitle>
          </DialogHeader>
          <DialogBody>
            {closing && (
              <>
                <p className="muted">
                  {m.track_close_lede({
                    title: closing.title,
                    company: closing.company,
                  })}
                </p>
                <div className="app-close-reasons">
                  {CLOSED_REASONS.map((reason) => (
                    <Button
                      key={reason}
                      variant="outline"
                      onClick={() => chooseReason(reason)}
                    >
                      {stageLabel(reason)}
                    </Button>
                  ))}
                </div>
              </>
            )}
          </DialogBody>
          <DialogFooter>
            {
              <Button variant="ghost" onClick={() => setClosing(null)}>
                {m.track_cancel()}
              </Button>
            }
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </DndContext>
  );
}
