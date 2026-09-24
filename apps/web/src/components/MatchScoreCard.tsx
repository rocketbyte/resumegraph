import { GlassPanel, Icon, ScoreRing } from '../ui/index.js';
import './match-score.css';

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
  const title = tailored ? 'Tailored match score' : 'Original match score';
  const showMovement = tailored && before != null;
  const delta = showMovement ? after - before : 0;

  return (
    <GlassPanel className="aside-card aside-card--score">
      {/*
       * The ring and the figures are one row; the caption sits BELOW it at full
       * width. Keeping the caption inside the row made it a third column in a
       * space already holding two, so in a narrow rail it wrapped to a ribbon
       * three words wide and pushed the title onto two lines.
       */}
      <div className="aside-card__score-row">
        <ScoreRing value={headline} label={title} />
        <div className="aside-card__score-figures">
          <p className="aside-card__role">{title}</p>

          {showMovement && (
            <p className="aside-card__movement">
              <span className="aside-card__was">{before}%</span>
              <Icon name="arrow_forward" size={14} />
              <strong>{after}%</strong>
              {delta > 0 && (
                <span className="aside-card__delta">+{delta} points</span>
              )}
            </p>
          )}
        </div>
      </div>

      <p className="aside-card__note">
        {tailored
          ? 'Measured against this posting, after the interview coach answers were folded in.'
          : 'Measured against the posting before tailoring.'}
      </p>
    </GlassPanel>
  );
}
