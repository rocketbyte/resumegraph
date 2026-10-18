import { useState } from 'react';
import type { Experience, ResumeObject } from '@cvgs/core';
import { Field, Input, Textarea } from '../ui/index.js';
import { m } from '../i18n/index.js';
import { IconCheck, IconPlus } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';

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
    <section className="builder" aria-label={m.builder_region()}>
      <p className="builder__lede">{m.builder_lede()}</p>

      <div className="builder__grid">
        <Field label={m.builder_your_name()}>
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
        <Field label={m.builder_email()} hint={m.common_optional()}>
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
        <Field label={m.builder_location()} hint={m.common_optional()}>
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder={m.builder_location_placeholder()}
            />
          )}
        </Field>
      </div>

      {roles.map((role, i) => (
        <fieldset key={i} className="builder__role">
          <legend className="builder__role-legend">
            {m.builder_role_n({ n: i + 1 })}
          </legend>

          <div className="builder__grid">
            <Field label={m.builder_company()}>
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  value={role.company}
                  onChange={(e) => setRole(i, { company: e.target.value })}
                />
              )}
            </Field>
            <Field label={m.builder_job_title()}>
              {({ id, describedBy }) => (
                <Input
                  id={id}
                  aria-describedby={describedBy}
                  value={role.title}
                  onChange={(e) => setRole(i, { title: e.target.value })}
                />
              )}
            </Field>
            <Field label={m.builder_started()} hint={m.builder_month_format()}>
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
              label={m.builder_ended()}
              hint={
                role.current
                  ? m.builder_still_there()
                  : m.builder_month_format()
              }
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
            <span>{m.builder_current()}</span>
          </label>

          <Field
            label={m.builder_what_you_did()}
            hint={m.builder_one_per_line()}
          >
            {({ id, describedBy }) => (
              <Textarea
                id={id}
                aria-describedby={describedBy}
                rows={4}
                value={role.bullets}
                onChange={(e) => setRole(i, { bullets: e.target.value })}
                placeholder={m.builder_bullets_placeholder()}
              />
            )}
          </Field>

          {roles.length > 1 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setRoles((rs) => rs.filter((_, j) => j !== i))}
            >
              {m.builder_remove_role()}
            </Button>
          )}
        </fieldset>
      ))}

      <div className="builder__actions">
        <Button
          variant="outline"
          onClick={() => setRoles((rs) => [...rs, emptyRole()])}
        >
          <IconPlus size={18} />
          {m.builder_add_role()}
        </Button>
        <span className="builder__spacer" />
        <Button variant="ghost" onClick={onCancel}>
          {m.common_cancel()}
        </Button>
        <Button disabled={!canSave} onClick={save}>
          {m.builder_use()}
          <IconCheck size={18} />
        </Button>
      </div>
    </section>
  );
}
