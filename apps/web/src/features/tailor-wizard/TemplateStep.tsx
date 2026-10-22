import { Suspense, useState } from 'react';
import { AnimatePresence, m as motion } from 'motion/react';
import { toast } from 'sonner';
import {
  IconArrowRight,
  IconCheck,
  IconCircleDashed,
} from '@tabler/icons-react';
import { TemplateDocument } from '@resumekit/react';
import '@resumekit/react/document.css';
import {
  asResumeObject,
  type ResumePresentation,
  type TailoredResume,
  type TemplateId,
} from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import { MatchScoreCard } from '../../components/MatchScoreCard.js';
import { createResumeClient, type ResumeClient } from '../../api.js';
import { m } from '../../i18n/index.js';
import { ApplicationAction } from '../applications/ApplicationAction.js';
import { TemplateRail } from '../template/TemplateRail.js';
import { Scene } from './Scene.js';
import { SETTLE, cascade, rise } from './motion.js';

/**
 * The finished résumé, dressed (#139): rendered in the chosen template beside
 * what changed and what is still missing. Choosing a template saves it as the
 * résumé's presentation — the same request the editor makes — so the preview
 * opens on what was chosen here.
 */
export function TemplateStep({
  runId,
  result,
  initialTemplate,
  matchScore,
  matchScoreAfter,
  guest,
  resumes,
  onFinish,
}: {
  runId: string;
  result: TailoredResume;
  initialTemplate: TemplateId;
  matchScore: number | null;
  matchScoreAfter: number | null;
  guest: boolean;
  resumes?: ResumeClient;
  onFinish(): void;
}) {
  const [template, setTemplate] = useState<TemplateId>(initialTemplate);
  const [client] = useState(() => resumes ?? createResumeClient());
  /* Rendered here, never stored from here: the server stamps `updated_at`
     when the choice is saved. */
  const presentation: ResumePresentation = {
    template_id: template,
    edits: [],
    updated_at: '',
  };

  function choose(next: TemplateId) {
    setTemplate(next);
    client
      .putPresentation(runId, { template_id: next, edits: [] })
      .catch(() => toast.error(m.track_action_failed()));
  }

  return (
    <Scene wide title={m.wiz_template_title()} lede={m.wiz_template_lede()}>
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="relative overflow-hidden rounded-lg border bg-(--color-surface-2) p-4 sm:p-6">
          <AnimatePresence mode="popLayout" initial={false}>
            <motion.div
              key={template}
              initial={{ opacity: 0, scale: 0.985 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 1.01 }}
              transition={SETTLE}
              className="mx-auto max-w-3xl shadow-[0_24px_60px_-28px_rgb(15_23_42/0.35)]"
            >
              {/* A template's code loads on first use; its page waits here,
                  not by suspending the whole wizard. */}
              <Suspense
                fallback={
                  <div className="aspect-[1/1.414] w-full animate-pulse rounded bg-white motion-reduce:animate-none" />
                }
              >
                <TemplateDocument
                  resume={asResumeObject(result.resume_object)}
                  presentation={presentation}
                  shrinkToFit
                />
              </Suspense>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* The finish first and always in view; the catalog scrolls beneath. */}
        <div className="flex flex-col gap-4 lg:sticky lg:top-0">
          <div className="flex flex-col gap-2">
            <Button size="lg" className="w-full" onClick={onFinish}>
              {m.wiz_open()}
              <IconArrowRight />
            </Button>
            {!guest && <ApplicationAction runId={runId} />}
            {guest && (
              <p className="text-center text-sm text-(--color-text-muted)">
                {m.wiz_guest_note()}
              </p>
            )}
          </div>

          <section className="flex flex-col gap-4 rounded-lg border bg-card p-4">
            <MatchScoreCard before={matchScore} after={matchScoreAfter} />
            {result.changes.length > 0 && (
              <div className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold">
                  {m.resume_what_changed()}
                </h2>
                <motion.ul
                  className="flex flex-col gap-1.5 text-sm"
                  variants={cascade(0.05, 0.2)}
                  initial="hidden"
                  animate="shown"
                >
                  {result.changes.map((change, i) => (
                    <motion.li key={i} variants={rise} className="flex gap-2">
                      <IconCheck
                        size={16}
                        className="mt-0.5 shrink-0 text-(--color-success-ink)"
                        aria-hidden="true"
                      />
                      {change}
                    </motion.li>
                  ))}
                </motion.ul>
              </div>
            )}
            {result.still_missing.length > 0 && (
              <div className="flex flex-col gap-2">
                <h2 className="text-sm font-semibold">
                  {m.resume_still_missing()}
                </h2>
                <ul className="flex flex-col gap-1.5 text-sm text-(--color-text-muted)">
                  {result.still_missing.map((gap, i) => (
                    <li key={i} className="flex gap-2">
                      <IconCircleDashed
                        size={16}
                        className="mt-0.5 shrink-0"
                        aria-hidden="true"
                      />
                      {gap}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <div className="max-h-[26rem] overflow-y-auto rounded-lg border bg-card p-3">
            <TemplateRail selected={template} onSelect={choose} />
          </div>
        </div>
      </div>
    </Scene>
  );
}
