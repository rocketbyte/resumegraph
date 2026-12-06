import { IconRosette } from '@tabler/icons-react';
import type { PublishedScore } from '@resumegraph/core';
import { m } from '../i18n/index.js';
import { ScoreRing } from '@/components/ScoreRing';

/**
 * The owner's published assessment scores (#146), above their resume. Only
 * topics they switched on reach this page, read live: turning one off takes
 * it off every link at once.
 */
export function VerifiedSkills({
  scores,
  locale,
}: {
  scores: readonly PublishedScore[];
  locale: string;
}) {
  if (scores.length === 0) return null;
  const date = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' });
  return (
    <section
      aria-labelledby="verified-skills"
      className="mb-(--space-5) w-[min(100%,8.5in)] rounded-(--radius-xl) border border-(--color-border) bg-(--color-surface) px-(--space-5) py-(--space-4) print:hidden"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-(--space-3) gap-y-1">
        <h2
          id="verified-skills"
          className="m-0 flex items-center gap-(--space-2) text-(length:--text-base) font-semibold"
        >
          <IconRosette
            aria-hidden
            className="size-5 text-(--color-success-ink)"
          />
          {m.asm_verified_title()}
        </h2>
        <p className="m-0 text-(length:--text-xs) text-(--color-text-muted)">
          {m.asm_verified_note()}
        </p>
      </div>
      <ul className="m-0 mt-(--space-3) grid list-none grid-cols-[repeat(auto-fill,minmax(min(100%,12rem),1fr))] gap-(--space-3) p-0">
        {scores.map((s) => (
          <li
            key={s.topic}
            className="flex items-center gap-(--space-3) rounded-(--radius-lg) bg-(--color-surface-2) px-(--space-3) py-(--space-2)"
          >
            <ScoreRing value={s.percent} size={44} toned label={s.topic} />
            <div className="min-w-0">
              <p className="m-0 truncate text-(length:--text-sm) font-semibold">
                {s.topic}
              </p>
              <p className="m-0 text-(length:--text-xs) text-(--color-text-muted)">
                {date.format(new Date(s.taken_at))}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
