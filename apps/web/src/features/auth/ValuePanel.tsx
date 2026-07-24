import { Badge, Card } from '../../ui/index.js';

const VALUE_POINTS = [
  {
    title: 'Never invents experience',
    body: 'Rewrites only from your resume and the answers you confirm — no fabricated claims.',
  },
  {
    title: 'ATS-safe formatting',
    body: 'Single column, exact keywords, quantified bullets — the 2026 recruiter and ATS rules.',
  },
  {
    title: 'A short guided interview',
    body: 'Fills the gaps in your own words, so the result is honest and truly yours.',
  },
];

/** Signed-out marketing panel: value points + an illustrative before→after demo. */
export function ValuePanel() {
  return (
    <section className="auth-value" aria-label="Why cv-graph-stack">
      <div className="auth-brand">
        <span className="auth-logo" aria-hidden="true">
          cv
        </span>
        <strong>cv-graph-stack</strong>
      </div>

      <h2 className="auth-headline">
        Tailor your resume to any job — grounded in your real experience.
      </h2>

      <ul className="auth-points">
        {VALUE_POINTS.map((p) => (
          <li key={p.title}>
            <strong>{p.title}</strong>
            <span className="muted">{p.body}</span>
          </li>
        ))}
      </ul>

      {/* Illustrative only — no live pipeline call before sign-in. */}
      <div className="auth-demo" aria-hidden="true">
        <Card className="auth-demo__card auth-demo__before">
          <span className="panel-heading">Before</span>
          <p>Responsible for the team’s cloud stuff and some CI work.</p>
        </Card>
        <span className="auth-demo__arrow">→</span>
        <Card className="auth-demo__card auth-demo__after">
          <div className="auth-demo__after-head">
            <span className="panel-heading">After</span>
            <Badge tone="success">ATS-ready</Badge>
          </div>
          <p>
            Led a 4-engineer platform team; cut CI pipeline time 45% (28→15 min)
            across 60+ services on AWS.
          </p>
        </Card>
      </div>
    </section>
  );
}
