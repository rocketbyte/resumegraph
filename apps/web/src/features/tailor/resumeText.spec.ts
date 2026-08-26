import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { resumeToText } from '@cvgs/core';
import { presentedResumeText, resumeFileName } from './resumeText';

const RESUME = {
  resume_object: {
    name: 'Ada Lovelace',
    contact: { email: 'ada@example.com' },
    links: [],
    summary: 'Original summary.',
    skills: [],
    experience: [
      {
        company: 'Acme',
        title: 'SRE',
        start: '2020-01',
        end: 'Present',
        bullets: ['Original bullet.'],
        tech: [],
      },
    ],
    education: [],
    certifications: [],
  },
  changes: [],
  answer_placements: [],
  still_missing: [],
};

describe('presentedResumeText', () => {
  it('writes what the document shows, not the writer’s original', () => {
    // The whole point of the .txt: somebody who corrected a bullet must not get
    // the uncorrected wording in the file they send to an employer.
    const text = presentedResumeText(
      { result: RESUME },
      [
        {
          kind: 'set',
          path: 'experience.0.bullets',
          value: ['Corrected bullet.'],
        },
      ],
      'harvard',
    );
    expect(text).toContain('Corrected bullet.');
    expect(text).not.toContain('Original bullet.');
  });

  it('is the writer’s resume when nothing has been edited', () => {
    const text = presentedResumeText({ result: RESUME }, [], 'harvard');
    expect(text).toContain('Original bullet.');
  });

  it('has nothing to write for a run with no result', () => {
    expect(presentedResumeText({}, [], 'harvard')).toBeNull();
  });

  it('names the file after the candidate', () => {
    expect(resumeFileName(RESUME, 'txt')).toBe('ada-lovelace-resume.txt');
  });
});

describe('there is one resume serializer, and it is in the domain layer', () => {
  it('is imported from @cvgs/core rather than redefined here', async () => {
    // The serialization moved to `libs/core` with `career-profile-core` (#39),
    // because the server needs the same function to ground a run on the career
    // record. A second copy under `apps/web` would be a second answer to "what
    // does this resume say", and the two would drift — silently, since only one
    // of them is what the candidate sees on the Copy button.
    /*
     * Resolved from the working directory rather than `import.meta.url`: under
     * Vite the module URL is a served path, not a file path, so it does not
     * resolve on disk. Both roots are tried because the runner may be invoked
     * from the workspace root or from the project.
     */
    const rel = 'src/features/tailor/resumeText.ts';
    const source = await readFile(
      existsSync(join(process.cwd(), rel))
        ? join(process.cwd(), rel)
        : join(process.cwd(), 'apps/web', rel),
      'utf8',
    );
    expect(source).toContain("from '@cvgs/core'");
    expect(source).not.toMatch(/function resume(Object)?ToText/);
  });

  it('produces the same text the domain layer produces', () => {
    expect(presentedResumeText({ result: RESUME }, [], 'harvard')).toBe(
      resumeToText(RESUME),
    );
  });
});
