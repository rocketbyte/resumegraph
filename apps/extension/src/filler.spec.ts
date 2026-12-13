import { describe, expect, it, vi } from 'vitest';
import { autofill } from './filler';

/* A Greenhouse-shaped application form: contact fields, a resume upload, and
   the questions that are the candidate's alone to answer. */
function form() {
  document.body.innerHTML = `
    <form>
      <label for="first_name">First Name *</label>
      <input id="first_name" name="job_application[first_name]" required />
      <label for="last_name">Last Name *</label>
      <input id="last_name" name="job_application[last_name]" required />
      <label for="email">Email *</label>
      <input id="email" type="email" required />
      <label for="phone">Phone</label>
      <input id="phone" type="tel" value="+44 20 7946 0000" />
      <label for="question_31104">LinkedIn Profile</label>
      <input id="question_31104" name="job_application[answers_attributes][0][text_value]" />
      <label for="resume">Resume/CV *</label>
      <input id="resume" type="file" required />
      <label for="sponsor">Will you now or in the future require visa sponsorship? *</label>
      <input id="sponsor" required />
      <label for="ref_name">Reference name</label>
      <input id="ref_name" />
      <label for="school">School</label>
      <input id="school" />
      <label for="degree_q">Do you have a bachelor's degree?</label>
      <input id="degree_q" />
      <label for="letter">Cover Letter</label>
      <textarea id="letter"></textarea>
      <select id="gender" required><option value=""></option><option>Decline</option></select>
    </form>`;
  return document;
}

describe('filling an application form', () => {
  it('fills contact, education and the letter, and leaves answers and questions alone', async () => {
    const doc = form();
    const heard = vi.fn();
    doc.getElementById('first_name')?.addEventListener('input', heard);

    const detected = await autofill({ mode: 'detect' }, doc);
    expect(detected.fields).toEqual([
      'firstName',
      'lastName',
      'email',
      'linkedin',
      'school',
    ]);
    expect(detected.upload).toBe(true);
    expect(detected.letter).toBe(true);
    expect((doc.getElementById('first_name') as HTMLInputElement).value).toBe(
      '',
    );

    const report = await autofill(
      {
        mode: 'fill',
        values: {
          firstName: 'Ana',
          lastName: 'López',
          fullName: 'Ana López',
          email: 'ana@example.com',
          phone: '+1 512 555 0100',
          linkedin: 'https://linkedin.com/in/ana',
          school: 'University of Texas at Austin',
          degree: "Bachelor's",
        },
        letter: { text: 'Dear hiring team,' },
      },
      doc,
    );

    const value = (id: string) =>
      (doc.getElementById(id) as HTMLInputElement).value;
    expect(value('first_name')).toBe('Ana');
    expect(value('last_name')).toBe('López');
    expect(value('email')).toBe('ana@example.com');
    expect(
      (doc.querySelector('#question_31104') as HTMLInputElement).value,
    ).toBe('https://linkedin.com/in/ana');
    /* A framework listening for input hears the change. */
    expect(heard).toHaveBeenCalled();

    /* Never overwritten, never answered. */
    expect(value('phone')).toBe('+44 20 7946 0000');
    expect(value('sponsor')).toBe('');
    expect(value('ref_name')).toBe('');
    /* A question about a degree is answered by the candidate, not the resume. */
    expect(value('degree_q')).toBe('');
    expect(value('school')).toBe('University of Texas at Austin');
    expect((doc.getElementById('letter') as HTMLTextAreaElement).value).toBe(
      'Dear hiring team,',
    );
    expect((doc.getElementById('gender') as HTMLSelectElement).value).toBe('');

    expect(report.fields).toEqual([
      'firstName',
      'lastName',
      'email',
      'linkedin',
      'school',
    ]);
    expect(report.letter).toBe(true);
    /* No file was given: the resume, sponsorship and gender are left. */
    expect(report.upload).toBe(false);
    expect(report.requiredLeft).toBe(3);
  });
});
