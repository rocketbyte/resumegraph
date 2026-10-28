import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  IconArrowRight,
  IconChecklist,
  IconUser,
  IconWorld,
} from '@tabler/icons-react';
import type { AssessmentList } from '@resumegraph/core';
import { m } from '../i18n/index.js';
import type { AssessmentsClient } from '../api/assessments.js';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button, buttonVariants } from '@/components/ui/button';
import { EmptyState } from '@/components/EmptyState';
import { LoadingState } from '@/components/LoadingState';
import { ScoreRing } from '@/components/ScoreRing';
import { PAGE, PAGE_HEAD, PAGE_LEDE, PAGE_TITLE } from '@/components/page';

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
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-(--space-4)">
      {list.topics.map((t) => {
        const result = t.result;
        return (
          <li key={t.slug}>
            <Link
              to={`/assessments/${t.slug}`}
              className="group flex h-full flex-col gap-(--space-4) rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) p-(--space-5) text-(--color-text) no-underline transition-[border-color,box-shadow,transform] duration-(--dur-base) ease-(--ease-out) hover:-translate-y-0.5 hover:border-(--color-border-hover) hover:shadow-(--shadow-md) focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-(--color-focus-ring) motion-reduce:transition-none motion-reduce:hover:translate-y-0"
            >
              <div className="flex items-start justify-between gap-(--space-3)">
                <div className="min-w-0">
                  <h2 className="m-0 truncate text-(length:--text-base) font-semibold">
                    {t.topic}
                  </h2>
                  <p className="m-0 mt-1 text-(length:--text-sm) text-(--color-text-muted)">
                    {result
                      ? `${m.asm_best({ percent: result.best.percent })} · ${m.asm_attempts({ count: result.attempts })}`
                      : m.asm_not_taken()}
                  </p>
                </div>
                {result ? (
                  <ScoreRing
                    value={result.best.percent}
                    size={52}
                    toned
                    label={t.topic}
                  />
                ) : (
                  <span
                    aria-hidden
                    className="grid size-[52px] shrink-0 place-items-center rounded-full bg-(--color-surface-2) text-(--color-text-subtle)"
                  >
                    <IconChecklist className="size-6" stroke={1.75} />
                  </span>
                )}
              </div>
              {(result?.public || !t.in_profile) && (
                <div className="flex flex-wrap gap-(--space-2)">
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
              )}
              <span className="mt-auto inline-flex items-center gap-1 text-(length:--text-sm) font-semibold text-(--color-accent)">
                {result ? m.asm_retake() : m.asm_take()}
                <IconArrowRight className="size-4 transition-transform duration-(--dur-base) group-hover:translate-x-0.5 motion-reduce:transition-none" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
