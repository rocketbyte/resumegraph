import { useMemo, useState } from 'react';
import { AnimatePresence, m as motion } from 'motion/react';
import {
  IconCircleCheck,
  IconCircleDashed,
  IconCircleHalf2,
  IconMessageCircle,
  type Icon as TablerIcon,
} from '@tabler/icons-react';
import type { JobSummary, Question, RequirementView } from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { cn } from '@/lib/utils';
import { m } from '../../i18n/index.js';
import { Scene, SceneCard, SceneLinks } from './Scene.js';
import { ScoreDial } from './ScoreDial.js';
import { Ticker } from './Ticker.js';
import { SETTLE } from './motion.js';

type Lane = 'strong' | 'partial' | 'none';
const LANES: {
  id: Lane;
  label: () => string;
  icon: TablerIcon;
  tone: string;
}[] = [
  {
    id: 'strong',
    label: m.wiz_lane_met,
    icon: IconCircleCheck,
    tone: 'text-(--color-success-ink)',
  },
  {
    id: 'partial',
    label: m.wiz_lane_partial,
    icon: IconCircleHalf2,
    tone: 'text-(--color-warning-ink)',
  },
  {
    id: 'none',
    label: m.wiz_lane_missing,
    icon: IconCircleDashed,
    tone: 'text-(--color-text-muted)',
  },
];

/** Roughly how long the questions take: most are answered in under a minute. */
const minutesFor = (questions: number) =>
  Math.max(1, Math.round(questions * 0.75));

const headline = (score: number | null) =>
  score == null
    ? m.wiz_analysis_done()
    : score >= 75
      ? m.wiz_match_strong()
      : score >= 50
        ? m.wiz_match_good()
        : m.wiz_match_room();

/**
 * What the run found (#152). While it reads, an indeterminate wait and a line
 * saying what is being done — no figure the run did not produce. Then the
 * match in one number and two lines, one way forward, and the details one
 * click away for whoever wants them.
 */
export function AnalysisStep({
  analyzing,
  requirements,
  questions,
  job,
  matchScore,
  onContinue,
  onWriteNow,
}: {
  analyzing: boolean;
  requirements: RequirementView[];
  questions: Question[];
  job: JobSummary | null;
  matchScore: number | null;
  onContinue(): void;
  onWriteNow(): void;
}) {
  /* A run reopened mid-interview carries no requirement list: the questions
     still say which requirements wanted proof, and how much. */
  const shown = useMemo<RequirementView[]>(
    () =>
      requirements.length > 0
        ? requirements
        : questions.map((q) => ({
            id: q.requirement_id,
            text: q.requirement,
            priority: q.priority,
            evidence: q.evidence,
          })),
    [requirements, questions],
  );
  const [details, setDetails] = useState(false);

  if (analyzing) {
    return (
      <Scene
        title={m.wiz_analysis_reading()}
        lede={m.wiz_analysis_reading_lede()}
      >
        <SceneCard
          aria-busy="true"
          className="items-center gap-5 px-6 py-10 text-center"
        >
          <Spinner className="size-8 text-(--color-accent)" />
          <Ticker
            lines={[
              m.wiz_reading_1(),
              m.wiz_reading_2(),
              m.wiz_reading_3(),
              m.wiz_reading_4(),
            ]}
            className="text-[0.9375rem] font-medium text-(--color-text-muted)"
          />
        </SceneCard>
      </Scene>
    );
  }

  const met = shown.filter((r) => r.evidence === 'strong').length;
  const asks = questions.length > 0;

  return (
    <Scene
      eyebrow={
        matchScore != null && (
          <ScoreDial
            to={matchScore}
            size={116}
            caption={m.wiz_match_word()}
            label={m.score_original()}
            className="mb-3"
          />
        )
      }
      title={headline(matchScore)}
      lede={
        job
          ? job.company
            ? m.wiz_match_for({ title: job.title, company: job.company })
            : job.title
          : undefined
      }
      actions={
        <>
          <Button
            size="lg"
            className="h-13 w-full text-base"
            onClick={asks ? onContinue : onWriteNow}
          >
            {asks ? m.wiz_start_questions() : m.wiz_write_resume()}
          </Button>
          <SceneLinks>
            {shown.length > 0 && (
              <Button
                variant="link"
                className="h-auto p-0"
                aria-expanded={details}
                onClick={() => setDetails((d) => !d)}
              >
                {details ? m.wiz_hide_details() : m.wiz_see_details()}
              </Button>
            )}
            {asks && (
              <Button
                variant="link"
                className="h-auto p-0 text-(--color-text-muted)"
                onClick={onWriteNow}
              >
                {m.wiz_write_now()}
              </Button>
            )}
          </SceneLinks>
        </>
      }
    >
      <SceneCard className="divide-y">
        {shown.length > 0 && (
          <Row icon={IconCircleCheck} tone="text-(--color-success-ink)">
            {m.wiz_match_clear({ met, total: shown.length })}
          </Row>
        )}
        <Row
          icon={IconMessageCircle}
          tone="text-(--color-accent)"
          aside={
            asks
              ? m.wiz_match_minutes({ minutes: minutesFor(questions.length) })
              : undefined
          }
        >
          {asks
            ? m.wiz_match_questions({ count: questions.length })
            : m.wiz_match_full()}
        </Row>
      </SceneCard>

      <AnimatePresence initial={false}>
        {details && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={SETTLE}
            className="overflow-hidden"
          >
            <SceneCard className="gap-5 p-5">
              {LANES.map((lane) => {
                const items = shown.filter((r) => r.evidence === lane.id);
                if (items.length === 0) return null;
                return (
                  <section key={lane.id} className="flex flex-col gap-2">
                    <h2
                      className={cn(
                        'flex items-center gap-1.5 text-sm font-semibold',
                        lane.tone,
                      )}
                    >
                      <lane.icon size={16} aria-hidden="true" />
                      {lane.label()}
                      <span className="text-(--color-text-muted) tabular-nums">
                        {items.length}
                      </span>
                    </h2>
                    <ul className="flex flex-col gap-1.5 ps-[1.375rem] text-sm text-(--color-text-muted)">
                      {items.map((r) => (
                        <li key={r.id}>{r.text}</li>
                      ))}
                    </ul>
                  </section>
                );
              })}
            </SceneCard>
          </motion.div>
        )}
      </AnimatePresence>
    </Scene>
  );
}

function Row({
  icon: Icon,
  tone,
  aside,
  children,
}: {
  icon: TablerIcon;
  tone: string;
  aside?: string;
  children: string;
}) {
  return (
    <p className="flex items-center gap-3.5 px-5 py-4 text-[0.9375rem]">
      <Icon size={20} className={cn('shrink-0', tone)} aria-hidden="true" />
      <span className="flex-1">{children}</span>
      {aside && (
        <span className="shrink-0 text-sm whitespace-nowrap text-(--color-text-muted)">
          {aside}
        </span>
      )}
    </p>
  );
}
