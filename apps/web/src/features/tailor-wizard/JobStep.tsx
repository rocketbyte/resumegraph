import { IconArrowLeft } from '@tabler/icons-react';
import type { Availability } from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { cn } from '@/lib/utils';
import { MIN_POSTING_CHARS } from '../../components/IntakePanel.js';
import { m } from '../../i18n/index.js';
import { UsageGate } from '../billing/UsageGate.js';
import { Scene, SceneCard, SceneLinks } from './Scene.js';

/** The posting, pasted whole; starting the run is the step's one action. */
export function JobStep({
  jobText,
  onJobText,
  caption,
  availability,
  onBack,
  onStart,
}: {
  jobText: string;
  onJobText(text: string): void;
  /** "From your application at Acme", when tailoring for one. */
  caption?: string;
  availability: Availability | null;
  onBack(): void;
  onStart(): void;
}) {
  const length = jobText.trim().length;
  const tooShort = length > 0 && length < MIN_POSTING_CHARS;
  const blocked = availability?.allowed === false;

  return (
    <Scene
      title={m.wiz_job_title()}
      lede={caption ?? m.wiz_job_lede()}
      width="medium"
      actions={
        <>
          <Button
            size="lg"
            className="h-13 w-full text-base"
            disabled={length < MIN_POSTING_CHARS || blocked}
            onClick={onStart}
          >
            {m.wiz_start()}
          </Button>
          <SceneLinks>
            <Button
              variant="link"
              className="h-auto p-0 text-(--color-text-muted)"
              onClick={onBack}
            >
              <IconArrowLeft />
              {m.common_back()}
            </Button>
          </SceneLinks>
        </>
      }
    >
      {blocked && (
        <div className="-my-2 [&>*]:my-0">
          <UsageGate operation="run" availability={availability} />
        </div>
      )}
      <SceneCard className="transition-[border-color,box-shadow] duration-(--dur-fast) has-focus-visible:border-(--color-accent) has-focus-visible:ring-3 has-focus-visible:ring-(--color-accent)/15">
        <Textarea
          aria-label={m.intake_job_description()}
          value={jobText}
          onChange={(e) => onJobText(e.target.value)}
          placeholder={m.intake_job_placeholder()}
          /* Its size is the room the page has left, never more: a long
             posting scrolls inside the box, and the page itself does not. */
          className={cn(
            'resize-none overflow-y-auto rounded-none border-0 bg-transparent px-5 py-4 text-[0.9375rem] leading-relaxed shadow-none field-sizing-fixed focus-visible:ring-0',
            blocked
              ? 'h-[clamp(7rem,calc(100dvh-37rem),26rem)]'
              : 'h-[clamp(7rem,calc(100dvh-32rem),26rem)]',
          )}
        />
        <p
          className="border-t bg-(--color-surface-2)/60 px-5 py-2.5 text-[0.8125rem] text-(--color-text-muted)"
          aria-live="polite"
        >
          {tooShort ? m.intake_job_too_short() : m.intake_job_hint()}
        </p>
      </SceneCard>
    </Scene>
  );
}
