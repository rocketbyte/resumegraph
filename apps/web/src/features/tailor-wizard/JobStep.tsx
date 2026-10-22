import { IconArrowLeft, IconSparkles } from '@tabler/icons-react';
import type { Availability } from '@resumegraph/core';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { MIN_POSTING_CHARS } from '../../components/IntakePanel.js';
import { m } from '../../i18n/index.js';
import { UsageGate } from '../billing/UsageGate.js';
import { Scene } from './Scene.js';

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
      actions={
        <>
          <Button variant="ghost" size="lg" onClick={onBack}>
            <IconArrowLeft />
            {m.common_back()}
          </Button>
          <Button
            size="lg"
            disabled={length < MIN_POSTING_CHARS || blocked}
            onClick={onStart}
          >
            <IconSparkles />
            {m.wiz_start()}
          </Button>
        </>
      }
    >
      <UsageGate operation="run" availability={availability} />
      <div className="flex flex-col gap-2">
        <Textarea
          aria-label={m.intake_job_description()}
          value={jobText}
          onChange={(e) => onJobText(e.target.value)}
          placeholder={m.intake_job_placeholder()}
          /* Its size is the room the page has, not the length of the paste:
             a long posting scrolls inside the box, and the actions below it
             stay where they are. */
          className="h-[clamp(14rem,calc(100dvh-25rem),38rem)] resize-none overflow-y-auto bg-card text-[0.9375rem] leading-relaxed field-sizing-fixed"
        />
        <p className="text-sm text-(--color-text-muted)" aria-live="polite">
          {tooShort ? m.intake_job_too_short() : m.intake_job_hint()}
        </p>
      </div>
    </Scene>
  );
}
