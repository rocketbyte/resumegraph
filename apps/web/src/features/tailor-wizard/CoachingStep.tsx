import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AnimatePresence, m as motion } from 'motion/react';
import {
  IconArrowLeft,
  IconArrowRight,
  IconBulb,
  IconCheck,
  IconWand,
} from '@tabler/icons-react';
import type { AnswerAttribution } from '@resumegraph/core';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Buddy } from '@/components/buddy/Buddy';
import { cn } from '@/lib/utils';
import type { UseRun } from '../../hooks/useRun.js';
import { m } from '../../i18n/index.js';
import {
  StepMark,
  WhereDidThisHappen,
  questionLabel,
} from '../tailor/InterviewDialog.js';
import { Leaving } from './Leaving.js';
import { Scene } from './Scene.js';
import { STEP, stepVariants } from './motion.js';

/**
 * The run's questions, one at a time (#139): the same questions, the same
 * attribution, the same single batch at the end as the interview dialog — no
 * model is called here. What changes is that the conversation is the page.
 */
export function CoachingStep({ run }: { run: UseRun }) {
  const { questions, cursor, currentQuestion: question, given } = run;
  const total = questions.length;
  const last = cursor + 1 >= total;
  const [text, setText] = useState('');
  const [where, setWhere] = useState<AnswerAttribution | undefined>();
  const [direction, setDirection] = useState(1);
  const box = useRef<HTMLTextAreaElement>(null);

  /* Each question shows the answer already given to it, if the candidate came back. */
  const requirementId = question?.requirement_id;
  useLayoutEffect(() => {
    if (!requirementId) return;
    setText(given[requirementId]?.answer ?? '');
    setWhere(given[requirementId]?.attribution);
    // Only when the question changes: `given` updating must not reset typing.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [requirementId]);

  useEffect(() => {
    box.current?.focus({ preventScroll: true });
  }, [cursor]);

  if (!question) return null;
  const roles = question.role_options ?? [];
  const asksWhere = roles.length > 0;
  const trimmed = text.trim();
  const ready = trimmed.length > 0 && (!asksWhere || where !== undefined);

  function next() {
    if (!ready) return;
    setDirection(1);
    run.answer(trimmed, where);
  }

  return (
    <Scene
      title={m.wiz_coaching_title()}
      lede={questionLabel(cursor, total)}
      actions={
        <>
          <Button
            variant="ghost"
            size="lg"
            disabled={cursor === 0}
            onClick={() => {
              setDirection(-1);
              run.back();
            }}
          >
            <IconArrowLeft />
            {m.common_back()}
          </Button>
          <Button size="lg" disabled={!ready} onClick={next}>
            {last ? m.coach_generate() : m.coach_next()}
            {last ? <IconWand /> : <IconArrowRight />}
          </Button>
        </>
      }
    >
      {/* Where the candidate is: each answered question pours its segment
          full. Nothing else accumulates above the question — the answer box
          stays where it is however many have been answered. */}
      <div className="flex gap-1.5" aria-hidden="true">
        {questions.map((q, i) => (
          <span
            key={q.requirement_id}
            className="relative h-1.5 flex-1 overflow-hidden rounded-full bg-(--color-surface-3)"
          >
            <motion.span
              className="absolute inset-0 origin-left rounded-full bg-[linear-gradient(90deg,#3d6ef0,#7c5cf5,#22b8e0)]"
              initial={false}
              animate={{
                scaleX: i < cursor ? 1 : i === cursor ? 0.18 : 0,
                opacity: i <= cursor ? 1 : 0,
              }}
              transition={{ type: 'spring', stiffness: 160, damping: 24 }}
            />
          </span>
        ))}
      </div>

      <AnimatePresence mode="popLayout" custom={direction} initial={false}>
        <motion.div
          key={question.requirement_id}
          custom={direction}
          variants={stepVariants}
          initial="enter"
          animate="center"
          exit="exit"
          transition={STEP}
        >
          <Leaving>
            <div className="flex flex-col gap-5">
              <div className="flex items-start gap-3">
                <Buddy
                  mood={trimmed.length > 0 ? 'writing' : 'idle'}
                  size={56}
                  className="-mt-1 shrink-0 max-sm:hidden"
                />
                <div className="flex min-w-0 flex-1 flex-col gap-2 rounded-2xl rounded-tl-sm bg-(--color-accent-surface) px-5 py-4 shadow-[0_12px_30px_-24px_rgb(61_110_240/0.6)]">
                  <p className="flex flex-wrap items-center gap-2 text-[0.8125rem] text-(--color-text-muted)">
                    <Badge
                      variant={
                        question.priority === 'must_have'
                          ? 'warning'
                          : 'secondary'
                      }
                    >
                      {question.priority === 'must_have'
                        ? m.coach_must_have()
                        : m.coach_nice_to_have()}
                    </Badge>
                    <span>{question.requirement}</span>
                  </p>
                  <p
                    className="text-[1.1875rem] leading-snug font-semibold tracking-[-0.01em]"
                    aria-live="polite"
                  >
                    {question.question}
                  </p>
                </div>
              </div>

              <section className="flex flex-col gap-2">
                <div className="flex items-center gap-2">
                  <StepMark n={1} done={trimmed.length > 0} />
                  <h2 className="text-[0.9375rem] font-semibold">
                    {m.coach_your_answer()}
                  </h2>
                </div>
                <Textarea
                  ref={box}
                  className="h-36 resize-none overflow-y-auto bg-card text-[0.9375rem] leading-relaxed field-sizing-fixed"
                  aria-label={m.coach_answer_label({
                    question: questionLabel(cursor, total),
                  })}
                  rows={4}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
                      e.preventDefault();
                      next();
                    }
                  }}
                  placeholder={m.coach_placeholder()}
                />
                <p
                  className={cn(
                    'flex min-h-5 items-center gap-1 text-[0.8125rem] text-(--color-text-subtle)',
                    /\d/.test(trimmed) && 'text-(--color-success-ink)',
                  )}
                >
                  {trimmed &&
                    (/\d/.test(trimmed) ? (
                      <>
                        <IconCheck size={14} />
                        {m.coach_nudge_good()}
                      </>
                    ) : trimmed.length > 60 ? (
                      <>
                        <IconBulb size={14} />
                        {m.coach_nudge_number()}
                      </>
                    ) : null)}
                </p>
              </section>

              {asksWhere && (
                <WhereDidThisHappen
                  roles={roles}
                  value={where}
                  onChange={setWhere}
                  name={`where-${question.requirement_id}`}
                />
              )}
            </div>
          </Leaving>
        </motion.div>
      </AnimatePresence>
    </Scene>
  );
}
