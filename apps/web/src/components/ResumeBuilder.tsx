import { useState } from 'react';
import type { Experience, ResumeObject } from '@resumegraph/core';
import { m } from '../i18n/index.js';
import { IconCheck, IconPlus } from '@tabler/icons-react';
import { Button } from '@/components/ui/button';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';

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
       * Hand-built resume: every candidate-only section starts empty.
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
    <section
      className="flex flex-col gap-(--space-4)"
      aria-label={m.builder_region()}
    >
      <p className="text-(length:--text-sm) text-(--color-text-muted)">
        {m.builder_lede()}
      </p>

      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] items-start gap-(--space-3)">
        <Field>
          <FieldLabel>{m.builder_your_name()}</FieldLabel>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            autoComplete="name"
          />
        </Field>
        <Field>
          <FieldLabel>{m.builder_email()}</FieldLabel>
          <Input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            autoComplete="email"
          />
          <FieldDescription>{m.common_optional()}</FieldDescription>
        </Field>
        <Field>
          <FieldLabel>{m.builder_location()}</FieldLabel>
          <Input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            placeholder={m.builder_location_placeholder()}
          />
          <FieldDescription>{m.common_optional()}</FieldDescription>
        </Field>
      </div>

      {roles.map((role, i) => (
        <fieldset
          key={i}
          className="m-0 flex flex-col gap-(--space-3) rounded-(--radius-md) border border-(--color-border) bg-(--color-surface-2) p-(--space-4)"
        >
          <legend className="px-(--space-2) text-(length:--text-xs) font-semibold tracking-(--tracking-caps) text-(--color-text-subtle) uppercase">
            {m.builder_role_n({ n: i + 1 })}
          </legend>

          <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,11rem),1fr))] items-start gap-(--space-3)">
            <Field>
              <FieldLabel>{m.builder_company()}</FieldLabel>
              <Input
                value={role.company}
                onChange={(e) => setRole(i, { company: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel>{m.builder_job_title()}</FieldLabel>
              <Input
                value={role.title}
                onChange={(e) => setRole(i, { title: e.target.value })}
              />
            </Field>
            <Field>
              <FieldLabel>{m.builder_started()}</FieldLabel>
              <Input
                value={role.start}
                onChange={(e) => setRole(i, { start: e.target.value })}
                placeholder="2021-03"
                inputMode="numeric"
              />
              <FieldDescription>{m.builder_month_format()}</FieldDescription>
            </Field>
            <Field>
              <FieldLabel>{m.builder_ended()}</FieldLabel>
              <Input
                value={role.current ? '' : role.end}
                disabled={role.current}
                onChange={(e) => setRole(i, { end: e.target.value })}
                placeholder="2024-06"
                inputMode="numeric"
              />
              {role.current
                ? m.builder_still_there()
                : m.builder_month_format() && (
                    <FieldDescription>
                      {role.current
                        ? m.builder_still_there()
                        : m.builder_month_format()}
                    </FieldDescription>
                  )}
            </Field>
          </div>

          <label className="flex cursor-pointer items-center gap-(--space-2) text-(length:--text-sm) text-(--color-text-muted) [&_input]:accent-(--color-accent)">
            <input
              type="checkbox"
              checked={role.current}
              onChange={(e) => setRole(i, { current: e.target.checked })}
            />
            <span>{m.builder_current()}</span>
          </label>

          <Field>
            <FieldLabel>{m.builder_what_you_did()}</FieldLabel>
            <Textarea
              rows={4}
              value={role.bullets}
              onChange={(e) => setRole(i, { bullets: e.target.value })}
              placeholder={m.builder_bullets_placeholder()}
            />
            <FieldDescription>{m.builder_one_per_line()}</FieldDescription>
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

      <div className="flex flex-wrap items-center gap-(--space-2)">
        <Button
          variant="outline"
          onClick={() => setRoles((rs) => [...rs, emptyRole()])}
        >
          <IconPlus size={18} />
          {m.builder_add_role()}
        </Button>
        <span className="flex-1" />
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
