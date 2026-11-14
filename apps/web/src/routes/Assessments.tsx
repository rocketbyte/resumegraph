import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconArrowRight,
  IconCheck,
  IconChecklist,
  IconCircleCheck,
  IconUser,
  IconWorld,
} from '@tabler/icons-react';
import {
  ASSESSMENT_QUESTIONS_PER_LEVEL,
  type AssessmentList,
  type AssessmentTopicView,
} from '@resumegraph/core';
import { m, useLocale } from '../i18n/index.js';
import type { AssessmentsClient } from '../api/assessments.js';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { EmptyState } from '@/components/EmptyState';
import { LoadingState } from '@/components/LoadingState';
import { ScoreRing } from '@/components/ScoreRing';
import { PAGE, PAGE_HEAD, PAGE_LEDE, PAGE_TITLE } from '@/components/page';
import { cn } from '@/lib/utils';
import {
  EYEBROW,
  HEADING,
  TILE,
  TRACK,
} from '../features/assessments/stage.js';
import {
  milestones,
  type Milestone,
  type MilestoneKey,
} from '../features/assessments/milestones.js';

/** A test's length, three levels of it; about a minute a question. */
const QUESTIONS = ASSESSMENT_QUESTIONS_PER_LEVEL * 3;
/** The pastel pairs a skill's tile can take (`--tile-1…5`). */
const TILES = 5;

type State =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; list: AssessmentList };

/**
 * Skills assessments (#146): one card per skill on the career profile, with
 * its best score and the way into its test, under the next test to take (#147).
 */
export function Assessments({ client }: { client: AssessmentsClient }) {
  const [state, setState] = useState<State>({ status: 'loading' });

  const load = useCallback(() => {
    setState({ status: 'loading' });
    client
      .list()
      .then((list) => setState({ status: 'ready', list }))
      .catch(() => setState({ status: 'failed' }));
  }, [client]);
  useEffect(load, [load]);

  return (
    <div data-slot="page" className={PAGE}>
      <header className={PAGE_HEAD}>
        <div>
          <h1 className={PAGE_TITLE}>{m.nav_assessments()}</h1>
          <p className={PAGE_LEDE}>{m.asm_lede()}</p>
        </div>
      </header>
      {state.status === 'loading' && <LoadingState />}
      {state.status === 'failed' && (
        <Alert variant="destructive" className="flex items-center gap-3">
          <span className="flex-1">{m.asm_load_failed()}</span>
          <Button size="sm" variant="outline" onClick={load}>
            {m.asm_try_again()}
          </Button>
        </Alert>
      )}
      {state.status === 'ready' && <Topics list={state.list} />}
    </div>
  );
}

function Topics({ list }: { list: AssessmentList }) {
  if (!list.has_profile && list.topics.length === 0) {
    return (
      <EmptyState
        icon={IconChecklist}
        title={m.asm_no_profile_title()}
        tailors
        steps={[
          m.asm_no_profile_step_1(),
          m.asm_no_profile_step_2(),
          m.asm_no_profile_step_3(),
        ]}
        action={
          <Link to="/resumes/new" className={buttonVariants()}>
            {m.asm_no_profile_cta()}
            <IconArrowRight />
          </Link>
        }
      >
        {m.asm_no_profile()}
      </EmptyState>
    );
  }
  if (list.topics.length === 0) {
    return (
      <EmptyState
        icon={IconUser}
        title={m.asm_no_skills_title()}
        action={
          <Link to="/global-resume" className={buttonVariants()}>
            {m.asm_no_skills_cta()}
          </Link>
        }
      >
        {m.asm_no_skills()}
      </EmptyState>
    );
  }
  return <TopicList topics={list.topics} />;
}

type Filter = 'all' | 'todo' | 'done';

function TopicList({ topics }: { topics: AssessmentTopicView[] }) {
  const [filter, setFilter] = useState<Filter>('all');
  const taken = topics.filter((t) => t.result);
  const todo = topics.filter((t) => !t.result);
  const shown = { all: topics, todo, done: taken }[filter];
  const ladder = milestones(taken.length, topics.length);
  const tabs: [Filter, string, number][] = [
    ['all', m.asm_tab_all(), topics.length],
    ['todo', m.asm_tab_todo(), todo.length],
    ['done', m.asm_tab_done(), taken.length],
  ];

  /* Sized by the room the shell leaves, not the screen: the sidebar can take it. */
  return (
    <div className="@container flex flex-col gap-(--space-4)">
      <NextUp
        next={todo.find((t) => t.in_profile) ?? todo[0]}
        taken={taken.length}
        total={topics.length}
        ladder={ladder}
      />
      <div className="grid gap-(--space-4) @min-[60rem]:grid-cols-[minmax(0,1fr)_17rem] @min-[60rem]:items-start @min-[60rem]:gap-(--space-5)">
        <Milestones ladder={ladder} taken={taken} />
        <Tabs
          value={filter}
          onValueChange={(next) => setFilter(next as Filter)}
          className="min-w-0 gap-(--space-3) @min-[60rem]:row-start-1"
        >
          <TabsList
            variant="line"
            aria-label={m.nav_assessments()}
            className="h-10 w-full justify-start gap-(--space-5) rounded-none border-b p-0 @max-[32rem]:gap-(--space-3)"
          >
            {tabs.map(([value, label, count]) => (
              <TabsTrigger
                key={value}
                value={value}
                className="h-full flex-none px-0 after:bottom-[-1px] after:bg-primary data-active:font-bold"
              >
                {label}
                <span className="text-(length:--text-xs) font-medium text-(--color-text-muted) tabular-nums">
                  {count}
                </span>
              </TabsTrigger>
            ))}
          </TabsList>
          <TabsContent
            value={filter}
            className="rounded-(--radius-lg) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring)"
          >
            {shown.length > 0 ? (
              <ul
                key={filter}
                className="@container/list m-0 flex list-none flex-col gap-(--space-2) p-0"
              >
                {shown.map((t, index) => (
                  <TopicCard key={t.slug} topic={t} index={index} />
                ))}
              </ul>
            ) : (
              <p className="m-0 rounded-(--radius-xl) border border-dashed border-(--color-border-hover) px-(--space-5) py-(--space-6) text-center text-(length:--text-sm) text-pretty text-(--color-text-muted)">
                {filter === 'todo' ? m.asm_todo_empty() : m.asm_done_empty()}
              </p>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

const NAME: Record<MilestoneKey, () => string> = {
  first: m.asm_ms_first,
  five: m.asm_ms_five,
  ten: m.asm_ms_ten,
  all: m.asm_ms_all,
};

/** The one primary action on the page: the next test, with Avo cheering it on. */
function NextUp({
  next,
  taken,
  total,
  ladder,
}: {
  next: AssessmentTopicView | undefined;
  taken: number;
  total: number;
  ladder: Milestone[];
}) {
  const goal = ladder.find((step) => !step.reached);
  return (
    <section
      aria-labelledby="asm-next"
      className="@container/next rounded-(--radius-2xl) border border-(--color-accent-line) bg-(image:--gradient-accent-soft) p-(--space-4) @min-[32rem]:px-(--space-5)"
    >
      <div className="flex flex-wrap items-center gap-x-(--space-4) gap-y-(--space-3)">
        <span
          className="grid size-12 shrink-0 place-items-center rounded-(--radius-lg) bg-(--color-surface) text-(--color-accent-ink)"
          aria-hidden="true"
        >
          {next ? (
            <IconChecklist className="size-6" stroke={1.75} />
          ) : (
            <IconCircleCheck className="size-6" stroke={1.75} />
          )}
        </span>
        <div className="min-w-0 flex-[1_1_14rem]">
          {next && <p className={EYEBROW}>{m.asm_next_eyebrow()}</p>}
          <h2
            id="asm-next"
            className={cn(
              HEADING,
              'm-0 text-(length:--text-lg) text-(--color-accent-ink)',
            )}
          >
            {!next
              ? m.asm_all_done_title()
              : taken
                ? m.asm_next_title({ count: taken })
                : m.asm_next_first_title()}
          </h2>
          <p className="m-0 mt-0.5 text-(length:--text-sm) text-pretty text-(--color-accent-ink-soft)">
            {next
              ? m.asm_next_text({ topic: next.topic, minutes: QUESTIONS })
              : m.asm_all_done_text()}
          </p>
        </div>
        {next && (
          <Link
            to={`/assessments/${next.slug}`}
            className={cn(
              buttonVariants({ size: 'lg' }),
              'px-(--space-4) @max-[32rem]/next:w-full',
            )}
          >
            {m.asm_next_cta()}
            <IconArrowRight />
          </Link>
        )}
      </div>
      <div className="mt-(--space-3) flex flex-wrap items-baseline justify-between gap-x-(--space-3) text-(length:--text-xs) font-semibold text-(--color-accent-ink-soft) tabular-nums">
        <span>{m.asm_summary_tested({ tested: taken, total })}</span>
        <span>
          {goal
            ? m.asm_ms_next({
                count: goal.at - taken,
                name: NAME[goal.key](),
              })
            : m.asm_ms_done()}
        </span>
      </div>
      <span aria-hidden className={cn(TRACK, 'mt-1 block h-2 overflow-hidden')}>
        <span
          className="block h-full rounded-full bg-(--color-accent) transition-[width] duration-(--dur-slow) ease-(--ease-out)"
          style={{ width: `${(taken / total) * 100}%` }}
        />
      </span>
    </section>
  );
}

function Tile({ topic, slug }: { topic: string; slug: string }) {
  const hue =
    ([...slug].reduce((sum, c) => sum + c.charCodeAt(0), 0) % TILES) + 1;
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 place-items-center rounded-(--radius-lg) font-heading text-(length:--text-sm) font-extrabold transition-transform duration-(--dur-base) ease-(--ease-spring) motion-safe:group-hover:scale-105 motion-safe:group-hover:-rotate-6"
      style={{
        background: `var(--tile-${hue})`,
        color: `var(--tile-${hue}-ink)`,
      }}
    >
      {topic.replace(/[^\p{L}\p{N}+#]/gu, '').slice(0, 2) || '?'}
    </span>
  );
}

function TopicCard({
  topic: t,
  index,
}: {
  topic: AssessmentTopicView;
  index: number;
}) {
  const locale = useLocale();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const result = t.result;

  return (
    <li
      className="motion-safe:animate-in motion-safe:duration-300 motion-safe:fade-in motion-safe:fill-mode-both motion-safe:slide-in-from-bottom-1"
      style={{ animationDelay: `${Math.min(index, 10) * 30}ms` }}
    >
      <Link
        to={`/assessments/${t.slug}`}
        className="group flex items-center gap-(--space-3) rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) px-(--space-4) py-(--space-3) text-(--color-text) no-underline transition-[border-color,box-shadow,translate] duration-(--dur-base) ease-(--ease-spring) hover:border-(--color-accent-line) hover:shadow-(--shadow-md) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) motion-safe:hover:-translate-y-0.5 @max-[30rem]/list:flex-wrap @max-[30rem]/list:px-(--space-3)"
      >
        {result ? (
          <ScoreRing
            value={result.best.percent}
            size={40}
            toned
            label={t.topic}
          />
        ) : (
          <Tile topic={t.topic} slug={t.slug} />
        )}
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-(--space-2) gap-y-0.5">
            <h2
              className={cn(
                HEADING,
                'm-0 min-w-0 text-(length:--text-base) font-bold wrap-anywhere',
              )}
            >
              {t.topic}
            </h2>
            {result?.public && (
              <Badge
                variant="secondary"
                className="gap-1 bg-(--color-accent-weak) font-semibold text-(--color-accent-ink)"
              >
                <IconWorld className="size-3.5" />
                {m.asm_public_badge()}
              </Badge>
            )}
            {!t.in_profile && (
              <Badge variant="outline">{m.asm_removed_skill()}</Badge>
            )}
          </div>
          <p className="m-0 text-(length:--text-sm) text-pretty text-(--color-text-muted)">
            {(result
              ? [
                  m.asm_best({ percent: result.best.percent }),
                  m.asm_attempts({ count: result.attempts }),
                  m.asm_taken_on({
                    date: date.format(new Date(result.latest.taken_at)),
                  }),
                ]
              : [m.asm_not_taken(), m.asm_fact_questions({ count: QUESTIONS })]
            ).join(' · ')}
          </p>
        </div>
        <span
          className={cn(
            buttonVariants({ size: 'sm' }),
            'h-8 rounded-(--radius-md) px-(--space-3) @max-[30rem]/list:w-full',
            result
              ? 'border-(--color-border-hover) bg-transparent text-(--color-text-muted) group-hover:border-(--color-accent) group-hover:bg-transparent group-hover:text-(--color-accent) hover:bg-transparent'
              : 'bg-(--color-accent-weak) text-(--color-accent-ink) group-hover:bg-primary group-hover:text-primary-foreground hover:bg-primary',
          )}
        >
          {result ? m.asm_retake() : m.asm_take()}
          <IconArrowRight className="transition-transform duration-(--dur-base) ease-(--ease-spring) motion-safe:group-hover:translate-x-1" />
        </span>
      </Link>
    </li>
  );
}

/** What has been won, and the scores once there are any. Beside the list when there is room. */
function Milestones({
  ladder,
  taken,
}: {
  ladder: Milestone[];
  taken: AssessmentTopicView[];
}) {
  const average = taken.length
    ? Math.round(
        taken.reduce((sum, t) => sum + (t.result?.best.percent ?? 0), 0) /
          taken.length,
      )
    : null;
  const published = taken.filter((t) => t.result?.public).length;

  return (
    <section
      aria-labelledby="asm-milestones"
      className="rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-4) @min-[60rem]:sticky @min-[60rem]:top-30 @min-[60rem]:col-start-2"
    >
      <h2
        id="asm-milestones"
        className={cn(HEADING, 'm-0 text-(length:--text-base) font-bold')}
      >
        {m.asm_ms_title()}
      </h2>
      <ul className="m-0 mt-(--space-2) grid list-none grid-cols-2 gap-x-(--space-3) gap-y-(--space-2) p-0 @min-[32rem]:grid-cols-4 @min-[60rem]:grid-cols-1">
        {ladder.map((step) => (
          <li
            key={step.key}
            className={cn(
              'flex min-w-0 items-center gap-(--space-2) text-(length:--text-sm)',
              step.reached ? 'font-bold' : 'text-(--color-text-muted)',
            )}
          >
            <span
              aria-hidden
              className={cn(
                'grid size-7 shrink-0 place-items-center rounded-full text-(length:--text-xs) font-extrabold tabular-nums',
                step.reached
                  ? 'bg-(--color-accent) text-(--color-on-accent) motion-safe:animate-in motion-safe:zoom-in-50'
                  : 'bg-(--color-surface-3)',
              )}
            >
              {step.reached ? <IconCheck className="size-4" /> : step.at}
            </span>
            <span className="min-w-0">
              {NAME[step.key]()}
              {step.reached && (
                <span className="sr-only"> ({m.asm_ms_reached()})</span>
              )}
            </span>
          </li>
        ))}
      </ul>
      {taken.length > 0 && (
        <dl className="m-0 mt-(--space-3) grid grid-cols-2 gap-(--space-2)">
          <Stat label={m.asm_stat_average()}>{`${average}%`}</Stat>
          <Stat label={m.asm_stat_public()}>{published}</Stat>
        </dl>
      )}
    </section>
  );
}

function Stat({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        TILE,
        'flex min-w-0 flex-col-reverse justify-end gap-0.5 px-(--space-3) py-(--space-2)',
      )}
    >
      <dt className="text-(length:--text-xs) font-semibold text-(--color-accent-ink-soft)">
        {label}
      </dt>
      <dd className={cn(HEADING, 'm-0 text-(length:--text-lg) tabular-nums')}>
        {children}
      </dd>
    </div>
  );
}
