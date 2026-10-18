import type { TailoredResume } from '@resumegraph/core';
import { m } from '../i18n/index.js';
import { Badge } from '@/components/ui/badge';

export interface ResumeViewProps {
  resume: TailoredResume;
  /**
   * Render `changes` / `still_missing` beneath the document. Off where the
   * surrounding layout already presents the audit in its own panel (the
   * tailoring review), so the same items are not shown — or announced — twice.
   */
  showAudit?: boolean;
}

/** The review step: the structured resume plus, optionally, the tailoring audit. */
export function ResumeView({ resume, showAudit = true }: ResumeViewProps) {
  const r = resume.resume_object;
  return (
    <section className="resume" aria-label={m.resume_label()}>
      <header>
        <h1>{r.name}</h1>
        {r.headline && <p className="headline">{r.headline}</p>}
        <p className="contact">
          {r.contact.email}
          {r.contact.location ? ` · ${r.contact.location}` : ''}
        </p>
      </header>

      {r.summary && (
        <>
          <h2>{m.resume_summary()}</h2>
          <p>{r.summary}</p>
        </>
      )}

      {r.skills.length > 0 && (
        <>
          <h2>{m.resume_skills()}</h2>
          <ul className="skills">
            {r.skills.map((g) => (
              <li key={g.category}>
                <strong>{g.category}:</strong> {g.items.join(', ')}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>{m.resume_experience()}</h2>
      {r.experience.map((exp, i) => (
        <article key={`${exp.company}-${i}`} className="experience">
          <h3>
            {exp.title} · {exp.company}
          </h3>
          <p className="dates">
            {exp.start} – {exp.end}
          </p>
          <ul>
            {exp.bullets.map((b, j) => (
              <li key={j}>{b}</li>
            ))}
          </ul>
        </article>
      ))}

      {r.education.length > 0 && (
        <>
          <h2>{m.resume_education()}</h2>
          <ul>
            {r.education.map((e, i) => (
              <li key={i}>
                {e.degree ? `${e.degree}, ` : ''}
                {e.school}
              </li>
            ))}
          </ul>
        </>
      )}

      {showAudit && (
        <aside className="audit">
          {resume.changes.length > 0 && (
            <>
              <h2>{m.resume_what_changed()}</h2>
              <ul>
                {resume.changes.map((c, i) => (
                  <li key={i}>{c}</li>
                ))}
              </ul>
            </>
          )}
          {resume.still_missing.length > 0 && (
            <>
              <h2>{m.resume_still_missing()}</h2>
              <div
                className="stack"
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  gap: 'var(--space-2)',
                }}
              >
                {resume.still_missing.map((m, i) => (
                  <Badge key={i} variant="warning">
                    {m}
                  </Badge>
                ))}
              </div>
            </>
          )}
        </aside>
      )}
    </section>
  );
}
