import { Link } from 'react-router-dom';
import type { UsageView } from '@cvgs/core';
import { Badge, Button, Card } from '../ui/index.js';

export interface DashboardProps {
  usage: UsageView | null;
  usageError: boolean;
  onRetryUsage: () => void;
}

/** Landing: primary action, plan/quota summary, recent activity. */
export function Dashboard({ usage, usageError, onRetryUsage }: DashboardProps) {
  return (
    <div className="section">
      <header className="section__head">
        <h1>Welcome back</h1>
        <p className="muted">Tailor a resume to a job, grounded in your real experience.</p>
      </header>

      <div className="dash-grid">
        <Card className="dash-cta">
          <h2>Tailor a resume</h2>
          <p className="muted">
            Upload your resume and a job description — we’ll interview you on the
            gaps and produce an ATS-ready result.
          </p>
          <Link to="/resumes" className="ui-btn ui-btn--primary ui-btn--md">
            Start tailoring
          </Link>
        </Card>

        <Card>
          <h2>Plan &amp; usage</h2>
          {usage ? (
            <div className="stack">
              <Badge tone="accent" style={{ textTransform: 'capitalize' }}>
                {usage.plan} plan
              </Badge>
              <p>
                <strong>{usage.remaining}</strong> of {usage.limit} runs left this
                period.
              </p>
            </div>
          ) : usageError ? (
            <div className="stack">
              <p className="muted">Couldn’t load your usage.</p>
              <Button variant="secondary" onClick={onRetryUsage}>
                Retry
              </Button>
            </div>
          ) : (
            <p className="muted">—</p>
          )}
        </Card>
      </div>

      <Card>
        <h2>Recent resumes</h2>
        <p className="muted">
          Your tailored resumes will appear here. You don’t have any yet — start
          your first one above.
        </p>
      </Card>
    </div>
  );
}
