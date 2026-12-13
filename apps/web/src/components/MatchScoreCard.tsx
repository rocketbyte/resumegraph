import { m } from '../i18n/index.js';
import { IconArrowRight } from '@tabler/icons-react';
import { ScoreRing } from '@/components/ScoreRing';

export interface MatchScoreCardProps {
  /** The ORIGINAL resume's match, as `gap_analyst` judged it. */
  before: number | null;
  /** The TAILORED resume's match, derived from the finished run (#27). */
  after: number | null;
  /** Written in the background, with no interview to speak of. */
  unattended?: boolean;
}

/**
 * The match-score card on a saved resume
 * (`tailored-match-score`, #27).
 *
 * It used to show ONE number — `gap_analyst`'s — captioned "Measured against
 * the posting before tailoring". The caption was honest and the card was still
 * wrong: the run had just finished, and the number described the resume the
 * candidate UPLOADED rather than the one the product had built for them.
 *
 * So it now leads with the tailored resume's match and shows the movement
 * beneath it. The delta is the value proposition rendered — a single replaced
 * number would hide it while inviting "78% of what?".
 *
 * It falls back to the before score, labelled as the original's, when no after
 * score exists: a run saved before this shipped, or a stream that ended without
 * the event. An unlabelled number is the exact failure being fixed here, so
 * neither branch ever renders one.
 *
 * It draws no panel of its own: it sits inside the saved resume's score panel,
 * and a panel within that panel cost the ring and its label their room.
 */
export function MatchScoreCard({
  before,
  after,
  unattended = false,
}: MatchScoreCardProps) {
  if (after == null && before == null) return null;

  const headline = after ?? (before as number);
  const tailored = after != null;
  const title = tailored ? m.score_tailored() : m.score_original();
  const showMovement = tailored && before != null;
  const delta = showMovement ? after - before : 0;

  return (
    <div className="flex flex-col gap-[15px]">
      {/*
       * The title above, at full width: beside the ring it had a third of the
       * card and wrapped in any language longer than English.
       */}
      <p className="text-[13.5px] leading-[1.25] font-bold text-(--color-text)">
        {title}
      </p>
      <div className="flex min-w-0 items-center gap-[15px]">
        <ScoreRing value={headline} label={title} />
        {showMovement && (
          <div className="flex min-w-0 flex-col gap-1">
            {/* Struck through only when there is something it changed from. */}
            {delta === 0 ? (
              <p className="text-[12.5px] leading-[1.45] text-(--color-text-muted)">
                {m.score_unchanged()}
              </p>
            ) : (
              <p className="my-(--space-1) flex flex-wrap items-baseline gap-(--space-2)">
                <span className="text-(--color-text-subtle) line-through">
                  {before}%
                </span>
                <IconArrowRight size={14} />
                <strong className="text-(length:--text-lg) text-(--color-success-ink)">
                  {after}%
                </strong>
                {delta > 0 && (
                  <span className="text-(length:--text-xs) font-semibold text-(--color-success)">
                    {m.score_delta({ delta })}
                  </span>
                )}
              </p>
            )}
          </div>
        )}
      </div>

      <p className="text-xs/[1.6] text-(--color-text-muted)">
        {!tailored
          ? m.score_note_original()
          : unattended
            ? m.score_note_background()
            : m.score_note_tailored()}
      </p>
    </div>
  );
}
