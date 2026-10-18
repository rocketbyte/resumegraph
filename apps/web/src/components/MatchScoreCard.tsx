import './match-score.css';
import { m } from '../i18n/index.js';
import { IconArrowRight } from '@tabler/icons-react';
import { GlassPanel } from '@/components/GlassPanel';
import { ScoreRing } from '@/components/ScoreRing';

export interface MatchScoreCardProps {
  /** The ORIGINAL resume's match, as `gap_analyst` judged it. */
  before: number | null;
  /** The TAILORED resume's match, derived from the finished run (#27). */
  after: number | null;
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
 * Shared rather than duplicated because the review panel and the saved-resume
 * page previously held two copies of this card, and a fix to one would have
 * silently left the other showing the old number.
 */
export function MatchScoreCard({ before, after }: MatchScoreCardProps) {
  if (after == null && before == null) return null;

  const headline = after ?? (before as number);
  const tailored = after != null;
  const title = tailored ? m.score_tailored() : m.score_original();
  const showMovement = tailored && before != null;
  const delta = showMovement ? after - before : 0;

  return (
    <GlassPanel className="aside-card aside-card--score">
      {/*
       * The title above, at full width: beside the ring it had a third of the
       * card and wrapped in any language longer than English.
       */}
      <p className="aside-card__role">{title}</p>
      <div className="aside-card__score-row">
        <ScoreRing value={headline} label={title} />
        {showMovement && (
          <div className="aside-card__score-figures">
            {/* Struck through only when there is something it changed from. */}
            {delta === 0 ? (
              <p className="aside-card__same">{m.score_unchanged()}</p>
            ) : (
              <p className="aside-card__movement">
                <span className="aside-card__was">{before}%</span>
                <IconArrowRight size={14} />
                <strong>{after}%</strong>
                {delta > 0 && (
                  <span className="aside-card__delta">
                    {m.score_delta({ delta })}
                  </span>
                )}
              </p>
            )}
          </div>
        )}
      </div>

      <p className="aside-card__note">
        {tailored ? m.score_note_tailored() : m.score_note_original()}
      </p>
    </GlassPanel>
  );
}
