import { KNOWLEDGE_BASE } from '@cvgs/core';
import { Badge, BrandMark, Icon } from '../../ui/index.js';

/**
 * The signed-out panel's copy, in the LANDING PAGE's voice.
 *
 * It used to be in a voice the marketing site had deliberately left behind. The
 * three points were "Never invents experience", "ATS-safe formatting" and "A
 * short guided interview" — and `apps/marketing/src/content.ts` rules two of
 * those out by name:
 *
 *   - "The page does NOT sell on what the product refuses to do. 'It will not
 *     invent your experience' is an engineering guarantee and it stays one …
 *     Said out loud to a candidate it frames the whole category as untrustworthy
 *     and puts the product on the defensive in its own headline."
 *   - "The word 'interview' is the product's internal name for the step and
 *     belongs in the code; it is not the page's word for it."
 *
 * So a visitor who clicked "Match my resume — free" on a page selling a
 * professional in their corner landed on a screen opening with a denial. This
 * is the same promise the landing page makes, continued.
 *
 * WHAT THIS SURFACE IS FOR is also different from the landing page's, and the
 * shape follows from it: nobody here needs to be won over — they clicked. What
 * is left is knowing what the next ten minutes ask of them, and the two risks
 * that stop a sign-up (what it costs, what happens to my resume). Hence the
 * three steps with their honest times, rather than a second pitch.
 *
 * Every claim traces to a source: the steps and their times are `SHOWCASE` in
 * `content.ts`, the privacy sentence is the public FAQ's own answer, and the
 * rule count is READ FROM THE KNOWLEDGE BASE rather than typed — the marketing
 * site's rule that a figure in copy comes from the catalog that enforces it.
 */
const STEPS = [
  {
    step: '01',
    time: 'A few seconds',
    title: 'Paste the posting.',
    body: 'Back comes the list of requirements you are scored on.',
  },
  {
    step: '02',
    time: 'Five minutes',
    title: 'Answer a few questions.',
    body: 'Only where your resume does not already show it.',
  },
  {
    step: '03',
    time: 'Under two minutes',
    title: 'Get the resume, and the receipts.',
    body: `Written to ${KNOWLEDGE_BASE.rules.length} published rules — plus what it could not prove.`,
  },
];

/** Signed-out value panel: the three steps + an illustrative before→after. */
export function ValuePanel() {
  return (
    <section className="auth-value" aria-label="How Resume Graph works">
      <div className="auth-brand">
        <span className="auth-logo">
          <BrandMark />
        </span>
        <span className="auth-brand__text">
          <strong>Resume Graph</strong>
        </span>
      </div>

      {/*
        The landing page's ARGUMENT, not its headline.

        This carried "Matched to the role. / With a recruiter in your corner."
        for a while — the landing page's `<h1>` verbatim, on the theory that
        message match is what a post-click screen owes a visitor. Read in place
        it just repeated the page they had come from, one click later.

        So it makes the same case in its own words: `PROBLEM[0]` in
        `content.ts` — "Say 'data pipelines' where it says 'ETL' and you read as
        a gap, with the same experience behind you." The split is unchanged, the
        payoff line in the brand's colour.

        No lede under it. There was one, and it was the three steps below
        compressed into a sentence — so the panel opened by saying the same
        thing twice and then ran off the bottom of the screen. Cutting the
        band that repeats the one under it beats writing a better version.
      */}
      <h1 className="auth-headline">
        Every posting is different.
        <em>Your resume should be too.</em>
      </h1>
      <ol className="auth-steps">
        {STEPS.map((s) => (
          <li key={s.step}>
            <span className="auth-steps__marker" aria-hidden="true">
              {s.step}
            </span>
            <span className="auth-steps__body">
              <span className="auth-steps__head">
                <strong>{s.title}</strong>
                <span className="auth-steps__time">{s.time}</span>
              </span>
              <span className="muted">{s.body}</span>
            </span>
          </li>
        ))}
      </ol>

      {/*
        Illustrative only — no live pipeline call before sign-in, and the
        content is invented for the same reason the marketing mocks are: a
        product whose promise is that it will not fabricate a candidate's
        experience cannot advertise itself with somebody's real resume.

        A STORE MANAGER, deliberately, and not the engineer this used to show.
        "Cut CI pipeline time 45%" and "evidenced CI/CD at scale" are legible to
        about one visitor in twenty; to everyone else the single worked example
        on the screen quietly says the product is not for them. Sales, headcount
        and staff turnover need no glossary, and the shape of the rewrite — a
        vague duty becoming scope plus two numbers — is the point being made,
        not the job it happens to be in.

        Distinct from the four careers the marketing gallery already invents
        (nurse, director of operations, data analyst, mechanical engineer) and
        from the hero's backend engineer, so the product's range reads wider
        across the two surfaces rather than narrower.

        It carries the receipts as well as the rewrite. Showing what the product
        could NOT prove is the one thing on this screen a competitor's page does
        not say, and it is cheaper here than a fourth paragraph claiming it.
      */}
      <figure className="auth-demo" aria-hidden="true">
        <div className="auth-demo__pair">
          <div className="auth-demo__card auth-demo__before">
            <span className="auth-demo__label">Before</span>
            <p>
              Responsible for the store, the team and day-to-day operations.
            </p>
          </div>
          <span className="auth-demo__arrow">
            <Icon name="arrow_forward" size={18} />
          </span>
          <div className="auth-demo__card auth-demo__after">
            <div className="auth-demo__after-head">
              <span className="auth-demo__label">Matched</span>
              <Badge tone="accent">ATS-safe</Badge>
            </div>
            <p>
              Led a 12-person team; grew store sales 18% and halved turnover.
            </p>
          </div>
        </div>

        {/*
          The receipts sit UNDER both cards, not inside the second one.
          Inside, they made the "after" card tall while the "before" card had
          one sentence in it — so the pair rendered as a card beside a mostly
          empty box. Out here they also read as what they are: the report on
          the change, rather than part of the rewrite.
        */}
        <ul className="auth-receipts">
          <li className="auth-receipts__ok">
            <Icon name="check" size={14} />
            Evidenced “team leadership”
          </li>
          <li className="auth-receipts__gap">
            <Icon name="lightbulb" size={14} />
            To strengthen: multi-site experience
          </li>
        </ul>
      </figure>

      {/* The public FAQ's own answer to "what happens to my resume?", in its
          own words — this is the screen where that question is being asked. */}
      <p className="auth-value__foot">
        <Icon name="lock" size={14} />
        Never shared, never sold, never used to train a model.
      </p>
    </section>
  );
}
