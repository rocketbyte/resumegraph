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
  SAVED_ON_BOARD,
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
import { IconPlus } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { APPLICATION_CARD } from './ApplicationCard.js';
import {
  extensionInstalled,
  extensionStoreUrl,
  inChromium,
} from '../extension/ExtensionPromo.js';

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
  const index = from ? BOARD_COLUMNS.indexOf(from) : 0;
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

/* A stage's column; dark mode keeps its sunken ground even under a drop. */
const COLUMN =
  'flex min-h-48 snap-start flex-col gap-2.5 rounded-lg border border-transparent bg-(--color-surface-2) p-2.5 transition-[border-color,background] duration-(--dur-fast) ease-(--ease-out) motion-reduce:transition-none dark:bg-(--color-canvas-sunken)';
const COLUMN_OVER = 'border-(--color-accent-line) bg-(--color-accent-tint)';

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
  onAdd,
  more,
  empty,
  folded,
}: {
  id: ColumnId;
  items: ApplicationSummary[];
  children: React.ReactNode;
  /** Present where a new application can start in this column. */
  onAdd?: () => void;
  /** Below the cards: the way to the ones the column leaves out. */
  more?: React.ReactNode;
  /** What an empty column says, in place of the default. */
  empty?: React.ReactNode;
  /** Folded to a slim strip that opens on click (Closed, on a wide board). */
  folded?: { open: boolean; toggle: () => void };
}) {
  const { setNodeRef, isOver } = useDroppable({ id });
  const label = m.track_column_label({
    stage: stageLabel(id),
    count: items.length,
  });

  if (folded && !folded.open) {
    /* Still a drop target: a card dropped here asks why it closed. */
    return (
      <section
        id={`app-col-${id}`}
        ref={setNodeRef}
        className={cn(COLUMN, 'w-12 items-center p-1.5', isOver && COLUMN_OVER)}
        data-stage={id}
        aria-label={label}
      >
        <button
          type="button"
          className="flex flex-1 flex-col items-center gap-2 rounded-(--radius-md) pt-2 text-[0.8125rem] font-semibold text-(--color-text-muted) hover:bg-(--color-surface-3) hover:text-(--color-text)"
          aria-expanded={false}
          aria-label={m.track_column_open({ label })}
          title={m.track_column_open({ label })}
          onClick={folded.toggle}
        >
          <span
            className={cn('size-2 shrink-0 rounded-[2px]', stageTone(id).dot)}
            aria-hidden="true"
          />
          <span className="[writing-mode:vertical-rl]" aria-hidden="true">
            {stageLabel(id)}{' '}
            <span className="font-medium tabular-nums">{items.length}</span>
          </span>
        </button>
      </section>
    );
  }

  return (
    <section
      id={`app-col-${id}`}
      className={cn(COLUMN, isOver && COLUMN_OVER)}
      data-stage={id}
      aria-label={label}
    >
      <header className="flex h-8 items-center gap-(--space-2) px-1">
        <span
          className={cn('size-2 shrink-0 rounded-[2px]', stageTone(id).dot)}
          aria-hidden="true"
        />
        <h2 className="m-0 flex-1 text-[0.8125rem] leading-[1.4] font-semibold">
          {stageLabel(id)}{' '}
          <span
            className="font-medium text-(--color-text-muted) tabular-nums"
            aria-hidden="true"
          >
            {items.length}
          </span>
        </h2>
        {folded && (
          <Button
            variant="ghost"
            size="sm"
            className="h-7 px-2 text-(--color-text-muted)"
            aria-expanded={true}
            onClick={folded.toggle}
          >
            {m.track_column_fold()}
          </Button>
        )}
        {onAdd && (
          <Button
            variant="ghost"
            size="icon-sm"
            className="text-(--color-text-muted)"
            aria-label={m.track_add_to({ stage: stageLabel(id) })}
            title={m.track_add_to({ stage: stageLabel(id) })}
            onClick={onAdd}
          >
            <IconPlus />
          </Button>
        )}
      </header>
      <div ref={setNodeRef} className="flex min-h-16 flex-1 flex-col gap-2.5">
        {children}
        {more}
        {items.length === 0 && (
          <div className="m-0 flex min-h-22 flex-col items-center justify-center gap-1 rounded-(--radius-md) border border-dashed border-(--color-border-hover) px-(--space-2) py-(--space-2) text-center text-(length:--text-xs) font-medium text-(--color-text-muted)">
            {empty ?? <p className="m-0">{m.track_column_empty()}</p>}
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * An empty Saved column: what lands here, and — where the browser can install
 * it and it is not installed — the extension that puts jobs here.
 */
function SavedEmpty() {
  return (
    <>
      <p className="m-0">{m.track_saved_empty()}</p>
      {inChromium() && !extensionInstalled() && (
        <a
          href={extensionStoreUrl()}
          target="_blank"
          rel="noreferrer"
          className="text-(--color-accent) underline-offset-3 hover:underline"
        >
          {m.track_saved_empty_ext()}
        </a>
      )}
    </>
  );
}

export interface ApplicationBoardProps extends CardActions {
  items: ApplicationSummary[];
  now?: Date;
  /** Start a new application; offered from Applied, where it starts. */
  onAdd?: () => void;
  /** Every saved job, in the list: where Saved's "Show all" goes. */
  onShowSaved?: () => void;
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
  onAdd,
  onShowSaved,
  ...actions
}: ApplicationBoardProps) {
  const board = useMemo(() => groupForBoard(items), [items]);
  const narrow = useNarrow();
  const [dragging, setDragging] = useState<ApplicationSummary | null>(null);
  const [closing, setClosing] = useState<ApplicationSummary | null>(null);
  /* Closed folds to a strip on a wide board, so the pipeline keeps its width. */
  const [closedOpen, setClosedOpen] = useState(false);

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
            </button>
          ))}
        </nav>
      )}
      <div
        className={cn(
          'grid min-h-48 flex-1 auto-cols-[16.5rem] grid-flow-col snap-x snap-proximity items-stretch gap-(--space-3) overflow-x-auto overscroll-x-contain pb-(--space-3)',
          /* The whole pipeline, Saved to Accepted, on a laptop beside the
             sidebar, with Closed folded to a strip at the end; opened, it
             takes a column and a narrower screen scrolls. */
          closedOpen
            ? 'grid-cols-[repeat(7,minmax(11rem,1fr))]'
            : 'grid-cols-[repeat(6,minmax(10rem,1fr))_auto]',
          'max-[719px]:min-h-0 max-[719px]:auto-cols-[88%] max-[719px]:grid-cols-none max-[719px]:snap-mandatory',
        )}
        role="region"
        aria-label={m.track_board_label()}
      >
        {BOARD_COLUMNS.map((id) => (
          <Column
            key={id}
            id={id}
            items={board[id]}
            onAdd={id === 'applied' ? onAdd : undefined}
            more={
              id === 'saved' &&
              board.saved.length > SAVED_ON_BOARD &&
              onShowSaved ? (
                <Button
                  variant="ghost"
                  size="sm"
                  className="justify-center text-(--color-accent)"
                  onClick={onShowSaved}
                >
                  {m.track_saved_show_all({ count: board.saved.length })}
                </Button>
              ) : undefined
            }
            empty={id === 'saved' ? <SavedEmpty /> : undefined}
            folded={
              id === 'closed' && !narrow
                ? {
                    open: closedOpen,
                    toggle: () => setClosedOpen((open) => !open),
                  }
                : undefined
            }
          >
            {(id === 'saved'
              ? board[id].slice(0, SAVED_ON_BOARD)
              : board[id]
            ).map((item) => (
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
          <article
            className={cn(
              APPLICATION_CARD,
              'rotate-[1.5deg] cursor-grabbing shadow-(--shadow-lg) motion-reduce:rotate-0',
            )}
          >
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
                <p className="text-(--color-text-muted)">
                  {m.track_close_lede({
                    title: closing.title,
                    company: closing.company,
                  })}
                </p>
                <div className="mt-(--space-4) flex flex-wrap gap-(--space-2)">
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
