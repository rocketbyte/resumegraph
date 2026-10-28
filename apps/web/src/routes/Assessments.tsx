import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconArrowRight,
  IconChecklist,
  IconUser,
  IconWorld,
} from '@tabler/icons-react';
import type { AssessmentList, AssessmentTopicView } from '@resumegraph/core';
import { m, useLocale } from '../i18n/index.js';
import type { AssessmentsClient } from '../api/assessments.js';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/EmptyState';
import { LoadingState } from '@/components/LoadingState';
import { ScoreRing } from '@/components/ScoreRing';
import { PAGE, PAGE_HEAD, PAGE_LEDE, PAGE_TITLE } from '@/components/page';
import { cn } from '@/lib/utils';

type State =
  | { status: 'loading' }
  | { status: 'failed' }
  | { status: 'ready'; list: AssessmentList };

/**
 * Skills assessments (#146): one card per skill on the career profile, with
 * its best score, and the way into its test.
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

function TopicList({ topics }: { topics: AssessmentTopicView[] }) {
  const locale = useLocale();
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  const taken = topics.filter((t) => t.result);
  const average = taken.length
    ? Math.round(
        taken.reduce((sum, t) => sum + (t.result?.best.percent ?? 0), 0) /
          taken.length,
      )
    : null;
  const published = taken.filter((t) => t.result?.public).length;

  return (
    <div className="mx-auto flex w-full max-w-[52rem] flex-col gap-(--space-5)">
      <dl className="m-0 grid grid-cols-3 gap-(--space-3) max-[560px]:grid-cols-1">
        <Stat label={m.asm_stat_tested()}>
          {m.asm_stat_tested_value({
            tested: taken.length,
            total: topics.length,
          })}
        </Stat>
        <Stat label={m.asm_stat_average()}>
          {average === null ? '—' : `${average}%`}
        </Stat>
        <Stat label={m.asm_stat_public()}>{published}</Stat>
      </dl>

      <ul className="m-0 flex list-none flex-col overflow-hidden rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) p-0 shadow-(--shadow-sm)">
        {topics.map((t) => {
          const result = t.result;
          return (
            <li
              key={t.slug}
              className="border-b border-(--color-border) last:border-b-0"
            >
              <Link
                to={`/assessments/${t.slug}`}
                className="group flex items-center gap-(--space-4) px-(--space-5) py-(--space-4) text-(--color-text) no-underline transition-colors duration-(--dur-base) ease-(--ease-out) hover:bg-(--color-surface-2) focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-(--color-focus-ring) motion-reduce:transition-none max-[560px]:px-(--space-4)"
              >
                {result ? (
                  <ScoreRing
                    value={result.best.percent}
                    size={48}
                    toned
                    label={t.topic}
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-12 shrink-0 place-items-center rounded-full border border-dashed border-(--color-border-hover) bg-(--color-surface-2) text-(--color-text-subtle) transition-colors duration-(--dur-base) group-hover:border-(--color-accent) group-hover:text-(--color-accent)"
                  >
                    <IconChecklist className="size-5" stroke={1.75} />
                  </span>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-(--space-2) gap-y-1">
                    <h2 className="m-0 truncate text-(length:--text-base) font-semibold">
                      {t.topic}
                    </h2>
                    {result?.public && (
                      <Badge variant="secondary" className="gap-1">
                        <IconWorld className="size-3.5" />
                        {m.asm_public_badge()}
                      </Badge>
                    )}
                    {!t.in_profile && (
                      <Badge variant="outline">{m.asm_removed_skill()}</Badge>
                    )}
                  </div>
                  <p className="m-0 mt-0.5 truncate text-(length:--text-sm) text-(--color-text-muted)">
                    {result
                      ? [
                          m.asm_best({ percent: result.best.percent }),
                          m.asm_attempts({ count: result.attempts }),
                          m.asm_taken_on({
                            date: date.format(new Date(result.latest.taken_at)),
                          }),
                        ].join(' · ')
                      : m.asm_not_taken()}
                  </p>
                </div>
                <span
                  className={cn(
                    'inline-flex shrink-0 items-center gap-1 rounded-full px-(--space-3) py-1.5 text-(length:--text-sm) font-semibold transition-colors duration-(--dur-base)',
                    result
                      ? 'text-(--color-text-muted) group-hover:bg-(--color-surface-3) group-hover:text-(--color-text)'
                      : 'bg-(--color-accent-weak) text-(--color-accent) group-hover:bg-(--color-accent) group-hover:text-white',
                  )}
                >
                  <span className="max-[480px]:sr-only">
                    {result ? m.asm_retake() : m.asm_take()}
                  </span>
                  <IconArrowRight className="size-4 transition-transform duration-(--dur-base) group-hover:translate-x-0.5 motion-reduce:transition-none" />
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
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
    <div className="flex flex-col gap-1 rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) px-(--space-5) py-(--space-4)">
      <dt className="text-(length:--text-xs) font-semibold tracking-[0.06em] text-(--color-text-muted) uppercase">
        {label}
      </dt>
      <dd className="m-0 font-heading text-(length:--text-2xl) font-bold tabular-nums">
        {children}
      </dd>
    </div>
  );
}
