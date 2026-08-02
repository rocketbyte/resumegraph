import { useState } from 'react';
import type { ResumeObject } from '@cvgs/core';
import { Button, Field, GlassPanel, Icon, Input } from '../../ui/index.js';

export interface StartFromScratchProps {
  onCreate: (resume: ResumeObject) => void;
  busy?: boolean;
}

/**
 * The only facts a placeholder cannot stand in for.
 *
 * Deliberately NOT a wizard that collects roles, education and skills through a
 * second metaphor. The candidate is about to spend an hour in an editor that
 * shows them a document; making them learn a form first — and then discover the
 * result does not look how they expected — is worse than putting them straight
 * in front of the document with each section labelled by what it is for.
 *
 * So this asks for the name and whatever contact details they choose to show,
 * and nothing else. Everything else belongs in the document.
 *
 * Empty sections and the guidance that describes them are the mechanism
 * `document-composition` (#37) owns. Until it lands, a new record starts empty
 * and the editor's own per-field hints do that job — see the note on
 * `emptyCareerResume`.
 */
export function StartFromScratch({ onCreate, busy }: StartFromScratchProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [location, setLocation] = useState('');

  const canCreate = name.trim().length > 0 && !busy;

  return (
    <GlassPanel className="profile-start">
      <h2 className="profile-start__title">Start your global resume</h2>
      <p className="profile-start__lede">
        Just your name to begin — everything else you will fill in on the
        document itself. Nothing here calls the AI, and it costs nothing.
      </p>

      <form
        className="profile-start__form"
        onSubmit={(e) => {
          e.preventDefault();
          if (!canCreate) return;
          onCreate(
            emptyCareerResume({
              name: name.trim(),
              email: email.trim(),
              location: location.trim(),
            }),
          );
        }}
      >
        <Field label="Your name">
          {({ id }) => (
            <Input
              id={id}
              value={name}
              required
              autoComplete="name"
              onChange={(e) => setName(e.target.value)}
            />
          )}
        </Field>
        <Field label="Email" hint="Optional — shown on the document">
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              type="email"
              value={email}
              autoComplete="email"
              onChange={(e) => setEmail(e.target.value)}
            />
          )}
        </Field>
        <Field label="Location" hint="Optional — e.g. Berlin, DE">
          {({ id, describedBy }) => (
            <Input
              id={id}
              aria-describedby={describedBy}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
            />
          )}
        </Field>

        <Button type="submit" size="lg" disabled={!canCreate}>
          Create my global resume
          <Icon name="arrow_forward" size={18} />
        </Button>
      </form>
    </GlassPanel>
  );
}

/**
 * A record holding only what the candidate typed.
 *
 * Every section is empty rather than pre-filled with example text, because
 * placeholder guidance in this product has a hard rule attached: it must never
 * become content, never be stored as a value, and never be exported. Writing
 * "Describe the project here" into `summary` would satisfy none of those — it
 * would be indistinguishable from something the candidate wrote, and it would
 * reach an employer.
 *
 * The mechanism that does this properly is `document-composition` (#37): section
 * guidance rendered from the template's block vocabulary, never stored. Until
 * then the sections are honestly empty, and the editor's per-field affordances
 * are what show the candidate where to type.
 */
export function emptyCareerResume(contact: {
  name: string;
  email: string;
  location: string;
}): ResumeObject {
  return {
    name: contact.name,
    contact: {
      ...(contact.email ? { email: contact.email } : {}),
      ...(contact.location ? { location: contact.location } : {}),
    },
    links: [],
    summary: '',
    skills: [],
    experience: [],
    education: [],
    certifications: [],
  };
}
