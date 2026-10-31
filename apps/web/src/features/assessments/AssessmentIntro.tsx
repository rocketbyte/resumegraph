import { useState } from 'react';
import {
  IconArrowLeft,
  IconArrowRight,
  IconChartBar,
  IconCircleCheck,
  IconClock,
  IconListCheck,
  IconPointer,
} from '@tabler/icons-react';
import {
  ASSESSMENT_BRIEFS,
  ASSESSMENT_LANGUAGES,
  ASSESSMENT_LANGUAGE_NAMES,
  ASSESSMENT_QUESTIONS_PER_LEVEL,
  type AssessmentBrief,
  type AssessmentLanguage,
} from '@resumegraph/core';
import { m } from '../../i18n/index.js';
import type {
  AssessmentFailure,
  AssessmentsClient,
} from '../../api/assessments.js';
import type { Prep } from './AssessmentFlow.js';
import { Alert } from '@/components/ui/alert';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Spinner } from '@/components/ui/spinner';
import { ScoreRing } from '@/components/ScoreRing';
import { cn } from '@/lib/utils';
import { EYEBROW, HEADING, STAGE, TILE } from './stage.js';

const FAILURE_COPY: Record<AssessmentFailure, () => string> = {
  unavailable: m.asm_unavailable,
  service: m.asm_service,
  rejected: m.asm_rejected,
  rate_limited: m.asm_rate_limited,
  expired: m.asm_expired,
  not_found: m.asm_load_failed,
  unknown: m.asm_load_failed,
};

const TYPE_COPY: Record<
  AssessmentBrief['question_types'][number],
  () => string
> = {
  conceptual: m.asm_type_conceptual,
  scenario: m.asm_type_scenario,
  applied: m.asm_type_applied,
  troubleshooting: m.asm_type_troubleshooting,
};

/** A topic's page: what the test covers, how long it is, and the way in. */
export function AssessmentIntro({
  client,
  slug,
  prep,
  language,
  onLanguage,
  onStart,
  onRemoved,
  onBack,
}: {
  client: AssessmentsClient;
  slug: string;
  prep: Prep;
  language: AssessmentLanguage;
  onLanguage: (language: AssessmentLanguage) => void;
  onStart: () => void;
  onRemoved: () => void;
  onBack: () => void;
}) {
  const info = 'info' in prep ? prep.info : undefined;
  const topic = info?.topic ?? null;
  const result = info?.result ?? null;
  const building = prep.status === 'building';
  const count = ASSESSMENT_QUESTIONS_PER_LEVEL * 3;

  return (
    <div className={STAGE}>
      <div className="mx-auto flex w-full max-w-[44rem] items-center">
        <Button variant="ghost" size="sm" onClick={onBack}>
          <IconArrowLeft />
          {m.asm_back()}
        </Button>
      </div>

      <main className="mx-auto mt-(--space-6) w-full max-w-[44rem] max-[700px]:mt-(--space-4)">
        {prep.status === 'loading' && (
          <div className="grid place-items-center py-(--space-10)">
            <Spinner />
          </div>
        )}

        {prep.status === 'failed' && (
          <Alert variant="destructive" className="flex items-center gap-3">
            <span className="flex-1">{FAILURE_COPY[prep.failure]()}</span>
            {prep.failure !== 'rejected' && prep.failure !== 'not_found' && (
              <Button size="sm" variant="outline" onClick={onStart}>
                {m.asm_try_again()}
              </Button>
            )}
          </Alert>
        )}

        {topic && info && (
          <article className="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 rounded-(--radius-2xl) border border-(--color-border) bg-(--color-surface) p-(--space-8) shadow-(--shadow-sm) max-[700px]:p-(--space-5)">
            <p className={EYEBROW}>{m.asm_eyebrow()}</p>
            <h1
              className={cn(
                HEADING,
                'm-0 mt-(--space-2) text-[length:clamp(var(--text-2xl),1.2rem_+_1.6vw,var(--text-3xl))] leading-(--leading-tight) text-balance',
              )}
            >
              {topic}
            </h1>
            <p className="m-0 mt-(--space-3) text-(length:--text-base) text-pretty text-(--color-text-muted)">
              {m.asm_intro_lede({ topic })}
            </p>

            <ul className="m-0 mt-(--space-6) grid list-none grid-cols-2 gap-(--space-3) p-0 max-[340px]:grid-cols-1">
              <Fact icon={IconListCheck}>
                {m.asm_fact_questions({ count })}
              </Fact>
              <Fact icon={IconChartBar}>{m.asm_fact_levels()}</Fact>
              <Fact icon={IconClock}>
                {m.asm_fact_time({ minutes: count })}
              </Fact>
              <Fact icon={IconPointer}>{m.asm_fact_answers()}</Fact>
            </ul>

            <h2
              className={cn(
                HEADING,
                'm-0 mt-(--space-6) text-(length:--text-base)',
              )}
            >
              {m.asm_evaluates_title()}
            </h2>
            <ul className="m-0 mt-(--space-3) grid list-none gap-(--space-2) p-0">
              {[
                m.asm_evaluates_1(),
                m.asm_evaluates_2({ topic }),
                m.asm_evaluates_3(),
              ].map((line) => (
                <li
                  key={line}
                  className="flex items-start gap-(--space-2) text-(length:--text-sm)"
                >
                  <IconCircleCheck
                    aria-hidden
                    className="mt-px size-4.5 shrink-0 text-(--color-accent)"
                  />
                  {line}
                </li>
              ))}
            </ul>

            <h2
              className={cn(
                HEADING,
                'm-0 mt-(--space-6) text-(length:--text-base)',
              )}
            >
              {m.asm_details_title()}
            </h2>
            <dl className="m-0 mt-(--space-3) grid grid-cols-[auto_1fr] items-center gap-x-(--space-4) gap-y-(--space-3) text-(length:--text-sm) max-[420px]:grid-cols-1 max-[420px]:gap-y-(--space-1)">
              <dt className="text-(--color-text-muted)">
                {m.asm_detail_types()}
              </dt>
              <dd className="m-0 flex flex-wrap gap-(--space-2) max-[420px]:mb-(--space-2)">
                {ASSESSMENT_BRIEFS[info.kind].question_types.map((type) => (
                  <Badge key={type} variant="secondary">
                    {TYPE_COPY[type]()}
                  </Badge>
                ))}
              </dd>
              <dt className="text-(--color-text-muted)">
                {m.asm_detail_audience()}
              </dt>
              <dd className="m-0 max-[420px]:mb-(--space-2)">
                {m.asm_audience_adults()}
              </dd>
              <dt className="text-(--color-text-muted)">
                {m.asm_detail_tone()}
              </dt>
              <dd className="m-0 max-[420px]:mb-(--space-2)">
                {m.asm_tone_professional()}
              </dd>
              <dt id="asm-language" className="text-(--color-text-muted)">
                {m.asm_detail_language()}
              </dt>
              <dd className="m-0">
                <Select
                  value={language}
                  disabled={building}
                  onValueChange={(value) =>
                    onLanguage(value as AssessmentLanguage)
                  }
                >
                  <SelectTrigger
                    aria-labelledby="asm-language"
                    className="w-full max-w-[14rem]"
                  >
                    <SelectValue>
                      {ASSESSMENT_LANGUAGE_NAMES[language]}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {ASSESSMENT_LANGUAGES.map((code) => (
                      <SelectItem key={code} value={code} lang={code}>
                        {ASSESSMENT_LANGUAGE_NAMES[code]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </dd>
            </dl>

            {result && (
              <LastResult
                client={client}
                slug={slug}
                topic={topic}
                best={result.best.percent}
                latest={result.latest.percent}
                onRemoved={onRemoved}
              />
            )}

            <div className="mt-(--space-8) flex flex-col items-center gap-(--space-3)">
              {prep.status === 'timeout' ? (
                <>
                  <p className="m-0 text-(length:--text-sm) text-(--color-text-muted)">
                    {m.asm_prepare_timeout()}
                  </p>
                  <Button size="lg" variant="outline" onClick={onStart}>
                    {m.asm_try_again()}
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    size="lg"
                    className="h-12 min-w-[14rem] rounded-(--radius-xl) px-(--space-6) text-(length:--text-base) max-[520px]:w-full"
                    disabled={building}
                    loading={building}
                    onClick={onStart}
                  >
                    {building
                      ? m.asm_preparing()
                      : result
                        ? m.asm_retake()
                        : m.asm_start()}
                    {!building && <IconArrowRight />}
                  </Button>
                  {building && (
                    <p
                      role="status"
                      className="m-0 max-w-[30rem] text-center text-(length:--text-sm) text-pretty text-(--color-text-muted)"
                    >
                      {m.asm_preparing_hint()}
                    </p>
                  )}
                </>
              )}
            </div>
          </article>
        )}
      </main>
    </div>
  );
}

function Fact({
  icon: Icon,
  children,
}: {
  icon: typeof IconClock;
  children: React.ReactNode;
}) {
  return (
    <li
      className={cn(
        TILE,
        'flex items-center gap-(--space-3) px-(--space-4) py-(--space-3) text-(length:--text-sm) font-semibold max-[520px]:gap-(--space-2) max-[520px]:px-(--space-3)',
      )}
    >
      <Icon aria-hidden className="size-5 shrink-0 text-(--color-accent)" />
      {children}
    </li>
  );
}

function LastResult({
  client,
  slug,
  topic,
  best,
  latest,
  onRemoved,
}: {
  client: AssessmentsClient;
  slug: string;
  topic: string;
  best: number;
  latest: number;
  onRemoved: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const remove = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await client.remove(slug);
      setConfirming(false);
      onRemoved();
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section
      aria-label={m.asm_your_score()}
      className="mt-(--space-6) flex items-center gap-(--space-4) rounded-(--radius-xl) border border-(--color-border) px-(--space-4) py-(--space-3)"
    >
      <ScoreRing value={best} size={56} toned label={topic} />
      <div className="min-w-0 flex-1">
        <p className={cn(HEADING, 'm-0 text-(length:--text-sm)')}>
          {m.asm_your_score()}
        </p>
        <p className="m-0 text-(length:--text-sm) text-(--color-text-muted)">
          {m.asm_last_result({ best, latest })}
        </p>
      </div>
      <Button variant="ghost" size="sm" onClick={() => setConfirming(true)}>
        {m.asm_delete()}
      </Button>

      <AlertDialog
        open={confirming}
        onOpenChange={(next) => {
          if (!next && !busy) setConfirming(false);
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{m.asm_delete_title({ topic })}</AlertDialogTitle>
            <AlertDialogDescription>
              {m.asm_delete_text()}
            </AlertDialogDescription>
          </AlertDialogHeader>
          {failed && (
            <p role="alert" className="text-sm text-destructive">
              {m.asm_delete_failed()}
            </p>
          )}
          <AlertDialogFooter>
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => setConfirming(false)}
            >
              {m.asm_cancel()}
            </Button>
            <Button
              variant="destructive"
              disabled={busy}
              loading={busy}
              onClick={() => void remove()}
            >
              {m.asm_delete_confirm()}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </section>
  );
}
