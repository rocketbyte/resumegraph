import { useState } from 'react';
import type { Experience, ResumeObject } from '@cvgs/core';
import { Button, Field, Icon, Input, Textarea } from '../ui/index.js';

/** One role as the form holds it — bullets stay a single textarea until submit. */
interface RoleDraft {
  company: string;
  title: string;
  start: string;
  end: string;
  current: boolean;
  bullets: string;
}

const emptyRole = (): RoleDraft => ({
  company: '',
  title: '',
  start: '',
  end: '',
  current: false,
  bullets: '',
});

/** A role the pipeline can actually use: an employer, a title and a start. */
function roleIsUsable(r: RoleDraft): boolean {
  return (
    r.company.trim().length > 0 &&
    r.title.trim().length > 0 &&
    r.start.trim().length > 0
  );
}

function toExperience(r: RoleDraft): Experience {
  return {
    company: r.company.trim(),
    title: r.title.trim(),
    start: r.start.trim(),
    // `end` is never empty in the schema, and "still there" is a fact the
    // candidate states rather than something inferred from a blank field.
    end: r.current ? 'Present' : r.end.trim() || 'Present',
    bullets: r.bullets
      .split('\n')
      .map((b) => b.replace(/^[-•*]\s*/, '').trim())
      .filter((b) => b.length > 0),
    tech: [],
  };
}

/** Back to drafts, so re-opening the form shows what was typed, not a blank one. */
function toDraft(e: Experience): RoleDraft {
  const current = e.end === 'Present';
  return {
    company: e.company,
    title: e.title,
    start: e.start,
    end: current ? '' : e.end,
    current,
    bullets: e.bullets.join('\n'),
  };
}

export interface ResumeBuilderProps {
  /** An earlier draft to re-open. Absent starts a blank form. */
  initial?: ResumeObject | null;
  onDone(resume: ResumeObject): void;
  onCancel(): void;
}

/**
 * Writing a resume from scratch, for someone with no file to upload.
 *
 * Deliberately a form and not a document editor. What the pipeline needs is the
 * candidate's real history — employers, titles, dates, what they did — and a
 * form asks for exactly that, in a shape that cannot come out malformed. A blank
 * page would ask them to be a typesetter before the product has done anything
 * for them, and the tailoring step is what turns this into a written resume.
 *
 * Nothing here is pre-filled with example text. Placeholder guidance disappears
 * when they type; a prefilled value gets left in and reaches an employer.
 */
export function ResumeBuilder({
  initial,
  onDone,
  onCancel,
}: ResumeBuilderProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [email, setEmail] = useState(initial?.contact.email ?? '');
  const [location, setLocation] = useState(initial?.contact.location ?? '');
  const [roles, setRoles] = useState<RoleDraft[]>(
    initial && initial.experience.length > 0
      ? initial.experience.map(toDraft)
      : [emptyRole()],
  );

  function setRole(i: number, patch: Partial<RoleDraft>) {
    setRoles((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));
  }

  const usable = roles.filter(roleIsUsable);
  const canSave = name.trim().length > 0 && usable.length > 0;

  function save() {
    onDone({
      name: name.trim(),
      /*
       * Hand-built résumé: every candidate-only section starts empty.
       *
       * A builder authors none of them — the candidate fills them in the
       * document, where each section is offered even while it holds nothing.
       */
      custom_sections: [],
      section_headings: {},
      achievements: [],
      courses: [],
      passions: [],
      languages: [],
      contact: {
        ...(email.trim() ? { email: email.trim() } : {}),
        ...(location.trim() ? { location: location.trim() } : {}),
      },
      links: [],
      summary: '',
      skills: [],
      experience: usable.map(toExperience),
      education: [],
      certifications: [],
    });
  }

  return (
    <section className="builder" aria-label="Create a resume">
      <p className="builder__lede">
        Just the facts — the tailoring step turns them into a written resume for
        the job you are applying to.
      </p>

      <div className="builder__grid">
        <Field label="Your name">
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          )}
        </Field>
        <Field label="Email" hint="Optional">
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          )}
        </Field>
        <Field label="Location" hint="Optional">
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Berlin, DE"
            />
          )}
        </Field>
      </div>

      {roles.map((role, i) => (
        <fieldset key={i} className="builder__role">
          <legend className="builder__role-legend">Role {i + 1}</legend>

          <div className="builder__grid">
            <Field label="Company">
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  value={role.company}
                  onChange={(e) => setRole(i, { company: e.target.value })}
                />
              )}
            </Field>
            <Field label="Job title">
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  value={role.title}
                  onChange={(e) => setRole(i, { title: e.target.value })}
                />
              )}
            </Field>
            <Field label="Started" hint="YYYY-MM">
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  value={role.start}
                  onChange={(e) => setRole(i, { start: e.target.value })}
                  placeholder="2021-03"
                  inputMode="numeric"
                />
              )}
            </Field>
            <Field
              label="Ended"
              hint={role.current ? 'Still there' : 'YYYY-MM'}
            >
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  value={role.current ? '' : role.end}
                  disabled={role.current}
                  onChange={(e) => setRole(i, { end: e.target.value })}
                  placeholder="2024-06"
                  inputMode="numeric"
                />
              )}
            </Field>
          </div>

          <label className="builder__current">
            <input
              type="checkbox"
              checked={role.current}
              onChange={(e) => setRole(i, { current: e.target.checked })}
            />
            <span>I still work here</span>
          </label>

          <Field label="What you did" hint="One per line">
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                aria-describedby={describedBy}
                rows={4}
                value={role.bullets}
                onChange={(e) => setRole(i, { bullets: e.target.value })}
                placeholder={
                  'Ran the deployment platform for 40 services\nCut release time from a day to an hour'
                }
              />
            )}
          </Field>

          {roles.length > 1 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRoles((rs) => rs.filter((_, j) => j !== i))}
            >
              Remove this role
            </Button>
          )}
        </fieldset>
      ))}

      <div className="builder__actions">
        <Button
          variant="secondary"
          onClick={() => setRoles((rs) => [...rs, emptyRole()])}
        >
          <Icon name="add" size={18} />
          Add another role
        </Button>
        <span className="builder__spacer" />
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
        <Button disabled={!canSave} onClick={save}>
          Use this resume
          <Icon name="check" size={18} />
        </Button>
      </div>
    </section>
  );
}
