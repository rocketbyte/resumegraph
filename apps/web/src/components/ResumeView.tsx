import type { TailoredResume } from '@cvgs/core';
import { Badge } from '../ui/index.js';

export interface ResumeViewProps {
  resume: TailoredResume;
}

/** The review step: the structured resume plus the tailoring audit. */
export function ResumeView({ resume }: ResumeViewProps) {
  const r = resume.resume_object;
  return (
    <section className="resume" aria-label="Tailored resume">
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
          <h2>Summary</h2>
          <p>{r.summary}</p>
        </>
      )}

      {r.skills.length > 0 && (
        <>
          <h2>Skills</h2>
          <ul className="skills">
            {r.skills.map((g) => (
              <li key={g.category}>
                <strong>{g.category}:</strong> {g.items.join(', ')}
              </li>
            ))}
          </ul>
        </>
      )}

      <h2>Experience</h2>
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
          <h2>Education</h2>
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

      <aside className="audit">
        {resume.changes.length > 0 && (
          <>
            <h2>What changed</h2>
            <ul>
              {resume.changes.map((c, i) => (
                <li key={i}>{c}</li>
              ))}
            </ul>
          </>
        )}
        {resume.still_missing.length > 0 && (
          <>
            <h2>Still missing</h2>
            <div className="stack" style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 'var(--space-2)' }}>
              {resume.still_missing.map((m, i) => (
                <Badge key={i} tone="warning">
                  {m}
                </Badge>
              ))}
            </div>
          </>
        )}
      </aside>
    </section>
  );
}
