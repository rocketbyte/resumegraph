import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  asResumeObject,
  cheapestPlanGranting,
  resolveTemplates,
} from '@cvgs/core';
import type {
  PutPresentationRequest,
  ResumeEdits,
  ResumePresentation,
  RunView,
  UsageView,
} from '@cvgs/core';
import type { AccountClient, ResumeClient, TemplateClient } from '../api.js';
import { EditResume } from './EditResume.js';
import { setLocale } from '../paraglide/runtime.js';
import { TemplateDocument } from '@resumekit/react';
import { preloadEditingLayer } from '@resumekit/react';

/**
 * `/resumes/:id/editor`.
 *
 * The properties defended here are the ones a candidate would feel: their
 * typing is not lost when they change template, a failed save does not also
 * lose the work, and an unfinished run does not open an editor over nothing.
 */

const RESUME: RunView['result'] = {
  resume_object: {
    name: 'Starlin Gil Cruz',
    contact: { email: 'me@example.com' },
    links: [],
    headline: 'Senior Software Engineer',
    summary: 'Ten years building backend platforms.',
    skills: [{ category: 'Backend', items: ['Node.js'] }],
    experience: [
      {
        company: 'Doral Health',
        title: 'Senior Software Engineer',
        start: '2024-02',
        end: 'Present',
        bullets: ['Designed NestJS microservices.', 'Improved API security.'],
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

/** The same resume with a second role, so an entry can be added between them. */
const TWO_ROLES: RunView['result'] = {
  ...RESUME,
  resume_object: {
    ...RESUME.resume_object,
    experience: [
      ...RESUME.resume_object.experience,
      {
        company: 'Acme',
        title: 'Engineer',
        start: '2020-01',
        end: '2024-01',
        bullets: ['Did things.'],
        tech: [],
      },
    ],
  },
} as RunView['result'];

function usage(plan: UsageView['plan']): UsageView {
  return {
    plan,
    limit: 3,
    used: 0,
    remaining: 3,
    period: '2026-07',
    credits: 0,
    subscription: null,
  };
}

interface Opts {
  /** Where the editor is entered, with any navigation state. */
  entry?: { pathname: string; search?: string; state?: unknown };
  plan?: UsageView['plan'];
  failSave?: boolean;
  templates?: TemplateClient['listTemplates'];
  /**
   * Hold each write open until it is released, so the test can be inside the
   * few hundred milliseconds a real save takes — which is where a candidate
   * does most of their typing and where the interesting bugs live.
   */
  hold?: boolean;
  /** What the server echoes back, when it is not what it was given. */
  echo?: (req: PutPresentationRequest) => PutPresentationRequest;
}

function clients(run: Partial<RunView>, opts: Opts = {}) {
  const saved: PutPresentationRequest[] = [];
  /** What the editor asked the server to call this document. */
  const renames: { runId: string; name: string }[] = [];
  const inFlight: (() => void)[] = [];
  const client: ResumeClient = {
    listRuns: async () => [],
    getRun: async () => ({ run_id: 'r1', status: 'done', ...run }) as RunView,
    exportPdf: () => Promise.reject(new Error('not stubbed')),
    getRunJob: () => Promise.reject(new Error('not stubbed')),
    deleteRun: async () => {
      throw new Error('this fake deletes nothing');
    },
    archiveRun: async () => {
      throw new Error('this fake archives nothing');
    },
    renameRun: async (runId, name) => {
      renames.push({ runId, name });
      return name === '' ? null : name;
    },
    putPresentation: async (_runId, req) => {
      saved.push(req);
      if (opts.hold) {
        await new Promise<void>((resolve) => inFlight.push(resolve));
      }
      if (opts.failSave) throw new Error('nope');
      return {
        ...(opts.echo ? opts.echo(req) : req),
        updated_at: '2026-07-31T00:00:00Z',
      } as ResumePresentation;
    },
  };
  const account: AccountClient = {
    getMe: async () => ({ uid: 'u1' }) as never,
    updateMe: async () => ({ uid: 'u1' }) as never,
    getUsage: async () => usage(opts.plan ?? 'pro'),
    deleteAccount: async () => ({ status: 'erased' }),
    exportData: async () => ({ blob: new Blob(['{}']), filename: 'data.json' }),
  };
  /** Let the oldest held write complete. */
  const release = async () => {
    await act(async () => {
      inFlight.shift()?.();
      await Promise.resolve();
    });
  };
  return { client, account, saved, release, renames };
}

/**
 * The space control for `label`, found the way a candidate finds it: by
 * pointing at each container until its rail offers it. At rest there is none.
 */
async function revealSpace(label: string): Promise<HTMLElement> {
  return waitFor(() => {
    const shown = screen.queryByLabelText(label);
    if (shown) return shown;
    for (const host of document.querySelectorAll('[data-rail-key]')) {
      fireEvent.pointerOver(host);
      const found = screen.queryByLabelText(label);
      if (found) return found;
    }
    throw new Error(`no rail offers "${label}"`);
  });
}

function renderRoute(run: Partial<RunView>, opts: Opts = {}) {
  const { client, account, saved, release, renames } = clients(run, opts);
  const templates: TemplateClient = {
    listTemplates: opts.templates ?? (async () => resolveTemplates()),
  };
  const view = render(
    <MemoryRouter initialEntries={[opts.entry ?? '/resumes/r1/editor']}>
      <Routes>
        <Route
          path="/resumes/:id/editor"
          element={
            <EditResume
              client={client}
              accountClient={account}
              templateClient={templates}
            />
          }
        />
      </Routes>
    </MemoryRouter>,
  );
  return { ...view, saved, release, renames };
}

/**
 * What the screen currently says about the document's safety.
 *
 * There is no save control to read it off any more, so the live region IS the
 * state — which is also the assertion worth making, since it is the only form
 * of this news a screen reader ever receives.
 */
function saveState(): string {
  const panel = screen.getByRole('region', { name: 'Document controls' });
  return panel.querySelector('[role="status"]')?.textContent ?? '';
}

/**
 * Wait for the document to have stored itself `count` times.
 *
 * `waitFor` rather than a fixed delay because the settle window is a real
 * timer and a loaded CI runner will not honour a sleep to the millisecond. The
 * ceiling is generous for the same reason `selectField`'s is.
 */
async function waitForSaves(saved: PutPresentationRequest[], count: number) {
  await waitFor(() => expect(saved).toHaveLength(count), { timeout: 5000 });
}

/**
 * Select a field the way the browser does — Craft.js binds selection to
 * `mousedown`, not `click` — retrying until the editing controls appear.
 *
 * The retry is not paranoia: an inline `ref` callback is re-invoked on every
 * render, so Craft briefly detaches and reattaches its handlers, and a synthetic
 * event dispatched into that window is dropped. A real user cannot hit it (their
 * click lands on a settled DOM, and a missed one is simply clicked again), but a
 * test firing at machine speed on a loaded CI runner hits it often enough to
 * matter.
 */
/*
 * Fetch the editing layer once, before any test reaches for a control.
 *
 * It is behind a dynamic import — `template-rendering` requires the read-only
 * document not to carry it — and under a full parallel run the loader took
 * longer than the waits allowed, so the suite failed on machine load rather
 * than on anything about the code. The editor does this on mount for the same
 * reason; here it makes the timings deterministic.
 */
beforeAll(() => preloadEditingLayer());

async function selectField(text: string | RegExp, reveals: RegExp) {
  await waitFor(
    () => {
      fireEvent.mouseDown(screen.getByText(text));
      // `getAllBy`: a selected list reveals several controls, and `getBy` would
      // throw on the multiple match rather than report the field as selected.
      expect(screen.getAllByLabelText(reveals).length).toBeGreaterThan(0);
    },
    /*
     * Far longer than the default second, because the editing layer arrives
     * through a dynamic import — `document-collections` (#57) keeps it out of
     * the read-only bundle — and the first test in a file pays for loading it,
     * on a machine that may be running six other projects' suites at the time.
     *
     * `waitFor` polls, so a generous ceiling costs nothing when the chunk is
     * quick; it only stops the suite failing on load rather than on code.
     */
    { timeout: 15000 },
  );
}
const click = (el: Element | HTMLElement) =>
  act(() => {
    fireEvent.click(el);
  });

describe('the editor route', () => {
  it('renders the run in a template with its controls beside it', async () => {
    renderRoute({ result: RESUME });

    expect(await screen.findByText('Harvard')).toBeTruthy();
    expect(screen.getByText('Designed NestJS microservices.')).toBeTruthy();
    // The rail stopped being a template chooser and became the document's
    // control column (#47), so it is named for what it now holds.
    expect(screen.getByLabelText('Document controls')).toBeTruthy();
  });

  it('opens saved, and writes nothing until the document changes', async () => {
    // Loading a resume is not editing one. Autosave that fired on mount would
    // put a write on the wire for every candidate who merely looked.
    const { saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(saveState()).toBe('All changes saved');
    expect(saved).toHaveLength(0);
    // And there is no control to press: saving is not something asked of them.
    expect(screen.queryByRole('button', { name: /save changes/i })).toBeNull();
  });

  it('saves a template carried in from the new-resume dialog', async () => {
    const { saved } = renderRoute(
      { result: RESUME },
      {
        entry: {
          pathname: '/resumes/r1/editor',
          search: '?template=executive',
          state: { adoptTemplate: true },
        },
      },
    );
    await waitFor(() => expect(saved).toHaveLength(1));
    expect(saved[0].template_id).toBe('executive');
  });

  it('saves nothing for a template from a plain link', async () => {
    const { saved } = renderRoute(
      { result: RESUME },
      {
        entry: {
          pathname: '/resumes/r1/editor',
          search: '?template=executive',
        },
      },
    );
    await screen.findByText('Designed NestJS microservices.');
    expect(saved).toHaveLength(0);
  });

  it('stores a removed bullet by itself, and stores only the overlay', async () => {
    // Removing a bullet is a finished act, so it is not waited on: the write
    // follows the click with nothing in between.
    const { saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    await waitForSaves(saved, 1);
    expect(saved[0]).toEqual({
      template_id: 'harvard',
      section_spacing: [],
      edits: [
        {
          kind: 'set',
          path: 'experience.0.bullets',
          value: ['Designed NestJS microservices.'],
        },
      ],
      // The style is always concrete so the toolbar always has state to show;
      // these values are the template's own, so saving them changes nothing.
      style: { font: 'helvetica', ink: 'ink', scale: 1 },
      formats: [],
      language: 'en',
    });
    // Stored, and the screen says so without being asked.
    await waitFor(() => expect(saveState()).toBe('All changes saved'));
  });

  it('saves a new resume in the app’s language', async () => {
    setLocale('es', { reload: false });
    const { saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    await waitForSaves(saved, 1);
    expect(saved[0]?.language).toBe('es');
  });

  it('waits for typing to settle, then stores the whole burst once', async () => {
    /*
     * The other half of the bargain the components make. A keystroke is not a
     * decision, so it is not written down as one — the request is deferred, and
     * a sentence costs the one write the candidate actually meant rather than
     * one per letter.
     */
    const { saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    const field = screen.getByLabelText(
      'experience.0.bullets.1',
    ) as HTMLTextAreaElement;

    for (const value of ['Improved API', 'Improved API sec', 'Improved auth']) {
      act(() => {
        fireEvent.change(field, { target: { value } });
      });
    }
    // Nothing on the wire while the candidate is still typing.
    expect(saved).toHaveLength(0);

    await waitForSaves(saved, 1);
    expect(saved[0]?.edits).toEqual([
      {
        kind: 'set',
        path: 'experience.0.bullets',
        value: ['Designed NestJS microservices.', 'Improved auth'],
      },
    ]);
  });

  it('saves around the candidate without rebuilding the field they are in', async () => {
    /*
     * The performance claim, asserted as the thing it would break.
     *
     * Autosave adds work on every keystroke, and the way that work goes wrong
     * is not a slow frame — it is the editor being re-rendered from the route
     * downwards, remounting the document and taking the caret out of the
     * candidate's sentence. The identity of the field they are typing in is the
     * one assertion that catches that: a remount cannot preserve it.
     */
    const { saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    const field = screen.getByLabelText('experience.0.bullets.1');

    act(() => {
      fireEvent.change(field, { target: { value: 'Improved auth' } });
    });
    await waitForSaves(saved, 1);
    await waitFor(() => expect(saveState()).toBe('All changes saved'));

    // The same node, still editable, still holding what was typed into it.
    const after = screen.getByLabelText(
      'experience.0.bullets.1',
    ) as HTMLTextAreaElement;
    expect(after).toBe(field);
    expect(after.value).toBe('Improved auth');
  });

  it('adds a role above another without blanking the one below it', async () => {
    /*
     * Reported as a role vanishing. An addition used to be addressed by the
     * position it was DRAWN in, so one inserted above the writer's second role
     * claimed `experience.1` — that role's own address. The editor built two
     * fields for one path, Craft.js resolved both to a single node, and the
     * writer's role rendered blank with its text filtered out of the overlay as
     * belonging to the addition.
     */
    const { container } = renderRoute({ result: TWO_ROLES });
    await screen.findByText('Harvard');
    await screen.findByText('Acme');

    await waitFor(
      () => {
        fireEvent.click(screen.getByText('Doral Health'));
        expect(
          screen.getAllByLabelText(/Add a role after 1/i).length,
        ).toBeGreaterThan(0);
      },
      { timeout: 15000 },
    );
    click(screen.getByLabelText(/Add a role after 1/i));

    await waitFor(() =>
      expect(container.querySelectorAll('[data-path$=".company"]').length).toBe(
        3,
      ),
    );

    // The writer's second role is still itself, and the new entry is addressed
    // past the end of the writer's array rather than on top of it.
    expect(screen.getByText('Acme')).toBeTruthy();
    expect(
      container.querySelector('[data-path="experience.1.title"]')?.textContent,
    ).toBe('Engineer');
    const paths = [
      ...container.querySelectorAll('[data-path$=".company"]'),
    ].map((el) => el.getAttribute('data-path'));
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain('experience.2.company');
  });

  it('holds the caret in a newly added entry while it is being typed into', async () => {
    /*
     * The other half of the same report: the field kept going out from under
     * the candidate mid-word.
     *
     * An addition's words live INSIDE its own `append` edit — that is what
     * folding them back is for — so keying the document's rebuild on the
     * overlay made every character typed into a new role read as a structural
     * change. The tree was rebuilt and the field unmounted. The rebuild is
     * keyed on the document's shape now, and a character does not change one.
     */
    const { container, saved } = renderRoute({ result: TWO_ROLES });
    await screen.findByText('Harvard');
    await screen.findByText('Acme');

    await waitFor(
      () => {
        fireEvent.click(screen.getByText('Doral Health'));
        expect(
          screen.getAllByLabelText(/Add a role after 1/i).length,
        ).toBeGreaterThan(0);
      },
      { timeout: 15000 },
    );
    click(screen.getByLabelText(/Add a role after 1/i));
    await waitFor(() =>
      expect(
        container.querySelector('[data-path="experience.2.title"]'),
      ).toBeTruthy(),
    );

    await waitFor(
      () => {
        fireEvent.mouseDown(
          container.querySelector(
            '[data-path="experience.2.title"]',
          ) as HTMLElement,
        );
        expect(document.querySelector('.tpl-input')).toBeTruthy();
      },
      { timeout: 15000 },
    );
    const field = document.querySelector('.tpl-input') as HTMLElement;

    // A word, typed the way one is: several changes with the node's own write
    // throttle elapsing between them, which is when the rebuild used to land.
    for (const text of ['S', 'St', 'Sta', 'Staff']) {
      act(() => {
        field.textContent = text;
        fireEvent.input(field);
      });
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 600));
      });
      // The same element, still open, still holding the caret.
      expect(document.querySelector('.tpl-input')).toBe(field);
      expect(document.activeElement).toBe(field);
    }

    /*
     * And what was typed reached the overlay, folded into the addition itself
     * rather than emitted as a replacement against a writer entry that does not
     * exist at that index. The add stores itself immediately, so this waits for
     * the write the TYPING caused, not the one the add did.
     */
    await waitFor(
      () => {
        const appended = saved
          .at(-1)
          ?.edits.find((edit) => edit.kind === 'append');
        expect((appended?.entry as { title?: string } | undefined)?.title).toBe(
          'Staff',
        );
      },
      { timeout: 5000 },
    );
  });

  it('lets a new skills group be named AND filled in', async () => {
    /*
     * A skills group is a category, a colon and the skills after it, and only
     * the category could be typed. The list is drawn inline — one run of text —
     * so an empty one had no text, no width and nothing to click: the group
     * could be named and then never filled in.
     */
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    await screen.findByText('Backend');

    await waitFor(
      () => {
        fireEvent.click(screen.getByText('Backend'));
        expect(
          screen.getAllByLabelText(/Add a skills group after 1/i).length,
        ).toBeGreaterThan(0);
      },
      { timeout: 15000 },
    );
    click(screen.getByLabelText(/Add a skills group after 1/i));
    await waitFor(() =>
      expect(
        container.querySelector('[data-path="skills.1.items"]'),
      ).toBeTruthy(),
    );

    /*
     * Both halves say what belongs in them, which is the whole of what was
     * missing: a field with no text and no guidance has no width, and a real
     * candidate cannot click on a box that is not there. jsdom will happily
     * dispatch at one, so this — and not the typing below — is what fails when
     * the guidance is gone.
     */
    for (const path of ['skills.1.category', 'skills.1.items']) {
      const field = container.querySelector(`[data-path="${path}"]`);
      expect(field?.getAttribute('data-empty')).toBe('true');
      expect(field?.getAttribute('data-placeholder')).toBeTruthy();
    }

    const open = async (path: string) => {
      await waitFor(
        () => {
          fireEvent.mouseDown(
            container.querySelector(`[data-path="${path}"]`) as HTMLElement,
          );
          expect(document.querySelector('.tpl-input')).toBeTruthy();
        },
        { timeout: 15000 },
      );
      return document.querySelector('.tpl-input') as HTMLElement;
    };
    const type = async (path: string, text: string) => {
      const field = await open(path);
      act(() => {
        field.textContent = text;
        fireEvent.input(field);
      });
      await act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 700));
      });
    };

    await type('skills.1.category', 'Frontend');
    await type('skills.1.items', 'React, CSS, Vite');
    act(() => {
      fireEvent.keyDown(document, { key: 'Escape' });
    });

    await waitFor(() => {
      const group = container.querySelectorAll('.tpl-harvard__skill-group')[1];
      expect(group?.textContent).toBe('Frontend: React, CSS, Vite');
    });
  });

  it('opens the gap above a section from the gap itself, and stores it', async () => {
    /*
     * The control IS the gap. There is no panel to find first and no region to
     * name — the handle sits at the position the space will appear, and every
     * position it can be dragged to is a step from the catalog, which is what
     * keeps the ATS guarantee enumerable.
     *
     * Driven from the keyboard here, because that is the half that is easy to
     * leave out: `editor-usability` names mouse-only editing as a defect, and a
     * gap that could only be opened by dragging would be exactly that.
     */
    const { container, saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const handle = await revealSpace('Space above Professional Summary');
    expect(handle.getAttribute('aria-valuenow')).toBe('0');

    /*
     * `PageDown` is a whole unit of the template's rhythm; an arrow key is one
     * fifth of it, which is the accuracy the scale offers and far too fine to
     * spell out here.
     */
    act(() => {
      handle.focus();
      fireEvent.keyDown(handle, { key: 'PageDown' });
      fireEvent.keyDown(handle, { key: 'PageDown' });
    });

    await waitFor(() =>
      expect(
        screen
          .getByLabelText('Space above Professional Summary')
          .getAttribute('aria-valuenow'),
      ).toBe('2'),
    );

    /*
     * The space is recorded on the SECTION's own element, as steps of the
     * template's own unit — not as a measurement, which is the whole of what
     * the bounding is for. Nothing is rendered to hold it: a wrapper would be
     * an element the editor has and the preview does not, and the two would
     * measure the same document differently.
     */
    const spaced = container.querySelector(
      '.tpl-harvard__section[data-spaced]',
    );
    expect(spaced?.getAttribute('style')).toContain('--tpl-space-steps: 2');
    expect(container.querySelector('.tpl-gap')).toBeNull();

    await waitFor(
      () =>
        expect(saved.at(-1)?.section_spacing).toEqual([
          { section: 'summary', space: 's2' },
        ]),
      { timeout: 5000 },
    );
  });

  it('opens the gap by dragging it, in whole steps', async () => {
    /*
     * The interaction the control exists for. What matters is not that a drag
     * works but that what it can express is exactly what the catalog holds:
     * the pointer distance is divided by the template's own spacing unit and
     * rounded, so a drag CHOOSES a step and never types a measurement.
     */
    const { saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    const handle = await revealSpace('Space above Experience');

    /*
     * `buttons: 1` is not ceremony. A move that reports no button held is a
     * pointer that came up somewhere this window never heard about, and the
     * drag ends there — otherwise the gap goes on following an unpressed
     * pointer, which is the worst kind of control: the document keeps changing
     * while the candidate is trying to read it.
     */
    act(() => {
      fireEvent.pointerDown(handle, { button: 0, pointerId: 1, clientY: 100 });
      fireEvent.pointerMove(window, {
        pointerId: 1,
        buttons: 1,
        clientY: 124,
      });
    });

    const opened = Number(
      screen
        .getByLabelText('Space above Experience')
        .getAttribute('aria-valuenow'),
    );
    expect(opened).toBeGreaterThan(0);

    act(() => {
      fireEvent.pointerUp(window, { pointerId: 1, clientY: 124 });
    });

    /*
     * A step token, never a distance — which is what makes the whole set of
     * reachable documents enumerable.
     */
    await waitFor(
      () =>
        expect(saved.at(-1)?.section_spacing).toEqual([
          {
            section: 'experience',
            // Fifths of a unit, so the id spells the tenths with an underscore
            // — a dot is a path separator everywhere else in the overlay.
            space: `s${String(opened).replace('.', '_')}`,
          },
        ]),
      { timeout: 5000 },
    );

    // And dragging back up closes it again, all the way to nothing stored.
    act(() => {
      fireEvent.pointerDown(handle, { button: 0, pointerId: 2, clientY: 200 });
      fireEvent.pointerMove(window, { pointerId: 2, buttons: 1, clientY: 40 });
      fireEvent.pointerUp(window, { pointerId: 2, clientY: 40 });
    });
    expect(
      screen
        .getByLabelText('Space above Experience')
        .getAttribute('aria-valuenow'),
    ).toBe('0');
    await waitFor(() => expect(saved.at(-1)?.section_spacing).toEqual([]), {
      timeout: 5000,
    });
  });

  it('stops dragging the moment the pointer is let go', async () => {
    /*
     * The complaint this exists for: the gap went on following the pointer with
     * nothing pressed.
     *
     * The move and release listeners were bound to the handle, on the
     * assumption that pointer capture would bring every event back to it. When
     * capture does not take — an unsupported browser, a pointer already
     * released, a synthesised event — the release lands elsewhere, the teardown
     * never runs, and the document keeps changing under a candidate who is
     * trying to read it. They are on the window now, torn down as one.
     */
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    const handle = await revealSpace('Space above Experience');

    act(() => {
      fireEvent.pointerDown(handle, { button: 0, pointerId: 7, clientY: 100 });
      fireEvent.pointerMove(window, {
        pointerId: 7,
        buttons: 1,
        clientY: 140,
      });
    });
    const held = screen
      .getByLabelText('Space above Experience')
      .getAttribute('aria-valuenow');
    expect(Number(held)).toBeGreaterThan(0);

    // Released somewhere the handle never hears about.
    act(() => {
      fireEvent.pointerUp(window, { pointerId: 7, clientY: 140 });
    });
    // The strip is no longer marked as being dragged...
    expect(
      container.querySelector('.tpl-rail__space[data-dragging]'),
    ).toBeNull();

    // ...and moving on does nothing at all.
    act(() => {
      fireEvent.pointerMove(window, { pointerId: 7, clientY: 400 });
    });
    expect(
      screen
        .getByLabelText('Space above Experience')
        .getAttribute('aria-valuenow'),
    ).toBe(held);
  });

  it('leaves no trace when a gap is closed again', async () => {
    /*
     * Returning a control to where it started should leave nothing behind —
     * the same rule that drops an emptied format. Both stores refuse a `none`
     * entry at the schema, so a gap that could not be closed would also be a
     * document that could not be saved.
     */
    const { saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    const handle = await revealSpace('Space above Experience');

    act(() => {
      handle.focus();
      fireEvent.keyDown(handle, { key: 'ArrowDown' });
    });
    await waitFor(() => expect(saved.at(-1)?.section_spacing).toHaveLength(1), {
      timeout: 5000,
    });

    act(() => {
      fireEvent.keyDown(screen.getByLabelText('Space above Experience'), {
        key: 'Home',
      });
    });
    await waitFor(() => expect(saved.at(-1)?.section_spacing).toEqual([]), {
      timeout: 5000,
    });
  });

  it('spaces one entry without opening up the others', async () => {
    /*
     * An entry's gap is addressed by its own PATH, on the per-field record its
     * bolding already travels on — so the space follows the job through a
     * reorder instead of staying at the position it was set in, and separating
     * one role does not separate every role.
     */
    const { container, saved } = renderRoute({ result: TWO_ROLES });
    await screen.findByText('Acme');

    const handle = await revealSpace('Space above role 2');
    act(() => {
      handle.focus();
      fireEvent.keyDown(handle, { key: 'PageDown' });
      fireEvent.keyDown(handle, { key: 'PageDown' });
      fireEvent.keyDown(handle, { key: 'PageDown' });
    });

    /*
     * Exactly one entry CARRIES space. Every entry is marked `data-spaced` —
     * that attribute is what makes an element the positioning context for its
     * own handle — so the signal is the recorded step count, not the marker.
     */
    /*
     * Exactly one entry carries space. Every entry is marked `data-spaced` —
     * that marker is what makes an element the positioning context for its own
     * handle, and it changes no pixel — so the signal is the recorded step
     * count.
     */
    await waitFor(() => {
      const spaced = [
        ...container.querySelectorAll('.tpl-harvard__entry'),
      ].filter((entry) =>
        entry.getAttribute('style')?.includes('--tpl-space-steps'),
      );
      expect(spaced).toHaveLength(1);
    });
    await waitFor(
      () =>
        expect(
          saved.at(-1)?.formats?.find((f) => f.path === 'experience.1'),
        ).toEqual({ path: 'experience.1', space: 's3' }),
      { timeout: 5000 },
    );
    // And nothing was recorded against the section, or against the other role.
    expect(saved.at(-1)?.section_spacing).toEqual([]);
    expect(saved.at(-1)?.formats).toHaveLength(1);
  });

  it('draws no control at rest, and one rail for the container pointed at', async () => {
    /*
     * Spacing is structural, and a resume with furniture drawn beside every
     * one of its parts reads as a form. At rest the document carries no control
     * at all; pointing at a container brings its rail, beside the paper.
     */
    const { container } = renderRoute({ result: TWO_ROLES });
    await screen.findByText('Acme');
    expect(container.querySelector('.tpl-rail')).toBeNull();
    expect(screen.queryAllByRole('slider')).toHaveLength(0);

    await revealSpace('Space above Experience');
    const rails = container.querySelectorAll('.tpl-rail');
    expect(rails).toHaveLength(1);
    /*
     * And it hangs off the resume element itself, not off a wrapper rendered to
     * hold it: a wrapper is an element the editor has and the preview does
     * not, and the same document then measures differently in the two.
     */
    expect(rails[0]?.parentElement?.hasAttribute('data-gap')).toBe(true);
    expect(rails[0]?.closest('[data-chrome]')).toBeTruthy();
  });

  it('addresses a reordered entry the same way the preview does', async () => {
    /*
     * The report: space set on a role stopped showing in the preview once the
     * roles were moved.
     *
     * Where an entry SITS was read from the authoring capability, which only the
     * editor mounts — so the saved-resume view and the export renderer fell back
     * to numbering entries by where they were DRAWN. A reordered resume then
     * disagreed with itself: the editor called a role `experience.1` while the
     * preview gave that name to whatever was drawn second. Everything addressed
     * per path moved with it — the space, and the bolding and the link beside
     * it.
     *
     * Asserted through the paths each surface actually emits, because that is
     * the thing that has to agree.
     */
    const paths = (root: Element) =>
      [...root.querySelectorAll('[data-path$=".company"]')].map((el) => ({
        path: el.getAttribute('data-path'),
        company: el.textContent,
      }));

    const { container, saved } = renderRoute({ result: TWO_ROLES });
    await screen.findByText('Acme');

    // Move the second role above the first, through the overlay's own control.
    await waitFor(
      () => {
        fireEvent.click(screen.getByText('Acme'));
        expect(
          screen.getAllByLabelText(/Move role 2 up/i).length,
        ).toBeGreaterThan(0);
      },
      { timeout: 15000 },
    );
    click(screen.getByLabelText(/Move role 2 up/i));

    await waitFor(() =>
      expect(
        paths(container.querySelector('.tpl-harvard') as Element)[0]?.company,
      ).toBe('Acme'),
    );
    const inEditor = paths(container.querySelector('.tpl-harvard') as Element);
    // The role that moved kept its own name rather than taking the first
    // position's.
    expect(inEditor[0]).toEqual({
      path: 'experience.1.company',
      company: 'Acme',
    });

    await waitForSaves(saved, 1);
    const stored = saved.at(-1) as PutPresentationRequest;

    // The same document, drawn by the surface a candidate sends to an employer.
    const preview = render(
      <TemplateDocument
        resume={asResumeObject(
          TWO_ROLES?.resume_object as Parameters<typeof asResumeObject>[0],
        )}
        presentation={{ ...stored, updated_at: '2026-09-02T00:00:00Z' }}
      />,
    );
    expect(
      paths(preview.container.querySelector('.tpl-harvard') as Element),
    ).toEqual(inEditor);
  });

  it('puts nothing between a section and its entries', async () => {
    /*
     * The fidelity rule, and the reason structural space renders no element of
     * its own.
     *
     * The gap used to be held by a wrapper. A wrapper is a real element: the
     * editor had one around every entry and the preview had none, so the two
     * measured the same resume differently — and worse, it made each entry an
     * only child, which silently turned Harvard's `:first-of-type` rule on for
     * every role. 4pt above each one on screen; 7pt in the preview and in the
     * PDF the candidate actually sends.
     *
     * jsdom computes no layout, so this asserts the thing that CAUSED it: the
     * parentage the template's own selectors are written against. `:first-of-type`
     * is the sharpest of them — under a wrapper every entry matches it, and here
     * exactly one per section may.
     */
    const { container } = renderRoute({ result: TWO_ROLES });
    await screen.findByText('Acme');
    await revealSpace('Space above Experience');

    const entries = [...container.querySelectorAll('.tpl-harvard__entry')];
    expect(entries.length).toBeGreaterThan(1);
    for (const entry of entries) {
      expect(entry.parentElement?.className).toBe('tpl-harvard__section');
    }
    for (const section of container.querySelectorAll('.tpl-harvard__section')) {
      expect(section.parentElement?.className).toBe('tpl-harvard');
      // The rule that gives the first entry a tighter margin than the rest.
      expect(
        section.querySelectorAll(':scope > .tpl-harvard__entry:first-of-type')
          .length,
      ).toBeLessThanOrEqual(1);
    }

    // Two roles in one section, and only one of them is the first of its type.
    const experience = entries[1]?.parentElement as Element;
    expect(experience.querySelectorAll('.tpl-harvard__entry')).toHaveLength(2);
    expect(
      experience.querySelectorAll('.tpl-harvard__entry:first-of-type'),
    ).toHaveLength(1);
  });

  it('keeps the handle out of the document it sits in', async () => {
    /*
     * A handle in every gap is a handle inside the resume's own text. The
     * readout is therefore an attribute the stylesheet draws, never a text
     * node: a word here would ride along with a candidate's copy-and-paste and
     * be read back by anything parsing the page — the same reasoning that keeps
     * field placeholders out of the exported PDF.
     */
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    await revealSpace('Space above Experience');

    const doc = container.querySelector('.tpl-harvard') as HTMLElement;
    expect(doc.textContent).not.toContain('Space');
    expect(doc.textContent).not.toContain('step');
    // Every handle is chrome, which is what the print rules and the read-only
    // surfaces key off.
    for (const handle of screen.getAllByRole('slider')) {
      expect(handle.closest('[data-chrome]')).toBeTruthy();
    }
  });

  it('removes an entry without tearing down the page it is on', async () => {
    /*
     * The complaint this exists for: removing one role felt like the whole
     * editor reloading. It was.
     *
     * A structural change has to rebuild Craft's node tree — `<Frame>` children
     * are its initial tree, read once, so a removal reaches the page no other
     * way. What it must NOT rebuild is the sheet the tree is drawn on. That
     * element is the scroll container, it holds the candidate's chosen zoom and
     * the page count, and destroying it dropped the canvas back to the top of
     * page one with the zoom reset — none of which is a consequence of the
     * resume's structure changing, and all of which is what somebody sees.
     *
     * Asserted by identity, because identity is the only thing a remount cannot
     * fake: the paper is the same element afterwards, and the entry is gone
     * from it.
     */
    const { container } = renderRoute({
      result: {
        ...RESUME,
        resume_object: {
          ...RESUME.resume_object,
          experience: [
            ...RESUME.resume_object.experience,
            {
              company: 'Acme',
              title: 'Engineer',
              start: '2020-01',
              end: '2024-01',
              bullets: ['Did things.'],
              tech: [],
            },
          ],
        },
      } as RunView['result'],
    });
    await screen.findByText('Harvard');
    await screen.findByText('Acme');

    const sheet = container.querySelector('.tpl-pages');
    const flow = container.querySelector('.tpl-pages__flow');
    expect(sheet).toBeTruthy();

    // Selecting the entry is what reveals its controls — the same click a
    // candidate makes before reaching for the bin.
    await waitFor(
      () => {
        fireEvent.click(screen.getByText('Acme'));
        expect(screen.getAllByLabelText(/Hide role 2/i).length).toBeGreaterThan(
          0,
        );
      },
      { timeout: 15000 },
    );
    click(screen.getByLabelText(/Hide role 2/i));

    await waitFor(() => expect(screen.queryByText('Acme')).toBeNull());
    expect(container.querySelector('.tpl-pages')).toBe(sheet);
    expect(container.querySelector('.tpl-pages__flow')).toBe(flow);
  });

  it('does not spin while the candidate is merely typing', async () => {
    /*
     * The complaint this exists for: the indicator "kept loading". A candidate
     * is unsaved for as long as they are writing a sentence, so drawing that
     * state as a spinner ran one for the whole sentence plus the settle delay,
     * and an honest "a write is coming" read as a hang. Motion belongs to the
     * write itself, which is over in a few hundred milliseconds.
     */
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    act(() => {
      fireEvent.change(screen.getByLabelText('experience.0.bullets.1'), {
        target: { value: 'Improved auth' },
      });
    });

    const status = container.querySelector('.fmt__status') as HTMLElement;
    await waitFor(() => expect(status.dataset['state']).toBe('dirty'));
    expect(status.getAttribute('title')).toBe('Not saved yet');
    expect(status.querySelector('.ui-loader')).toBeNull();
  });

  it('writes again for typing that landed while a save was in flight', async () => {
    /*
     * A save is a network round trip and a candidate types straight through it.
     * `settle` steps aside while a write is in flight — it must not overwrite
     * the report that write is about to make — so the completing save is the
     * only thing that can notice those keystrokes. Comparing the server's echo
     * against what was SENT compares the request with itself: it always
     * matches, the mid-flight typing was pronounced saved, and the second write
     * never came. Silent loss, with a tick on screen saying otherwise.
     */
    const { saved, release } = renderRoute({ result: RESUME }, { hold: true });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    const field = screen.getByLabelText('experience.0.bullets.1');
    act(() => {
      fireEvent.change(field, { target: { value: 'First' } });
    });
    await waitForSaves(saved, 1);

    // Mid-flight: the request is out, and the candidate keeps writing.
    act(() => {
      fireEvent.change(field, { target: { value: 'Second' } });
    });
    await release();

    await waitForSaves(saved, 2);
    await release();
    expect(saved[1]?.edits).toEqual([
      {
        kind: 'set',
        path: 'experience.0.bullets',
        value: ['Designed NestJS microservices.', 'Second'],
      },
    ]);
    await waitFor(() => expect(saveState()).toBe('All changes saved'));
  });

  it('writes once, whatever shape the server echoes back', async () => {
    /*
     * The double-save. `PUT /runs/:id/presentation` replies with its Zod-parsed
     * body, and a parse rebuilds objects in the SCHEMA's key order rather than
     * the request's — so a document that round-tripped perfectly came back
     * comparing as different under `JSON.stringify`, settled on `dirty`, and
     * was written a second time. Every keystroke cost two requests.
     *
     * What the server sends back is not consulted at all now, so the echo here
     * is deliberately hostile: reordered keys AND a dropped field. One write.
     */
    const { saved } = renderRoute(
      { result: RESUME },
      {
        echo: (req) => ({
          formats: req.formats,
          edits: (req.edits ?? []).map(
            (edit) =>
              Object.fromEntries(
                Object.entries(edit).reverse(),
              ) as (typeof req.edits)[number],
          ),
          template_id: req.template_id,
        }),
      },
    );
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    await waitForSaves(saved, 1);
    await waitFor(() => expect(saveState()).toBe('All changes saved'));
    // Long enough for a settle delay to have come and gone.
    await new Promise((resolve) => setTimeout(resolve, 1500));
    expect(saved).toHaveLength(1);
  });

  it('opens a designed resume with its stored edits already applied', async () => {
    renderRoute({
      result: RESUME,
      presentation: {
        template_id: 'harvard',
        edits: [{ kind: 'set', path: 'headline', value: 'Staff Engineer' }],
        updated_at: '2026-07-30T00:00:00Z',
      },
    });

    expect(await screen.findByText('Staff Engineer')).toBeTruthy();
    // Already saved — the stored overlay is not a pending change.
    expect(saveState()).toBe('All changes saved');
  });

  it('drops additions nobody ever typed into when it opens one', async () => {
    /*
     * An overlay records what the candidate decided; an entry with nothing in it
     * records none, draws no item in the preview or the export, and one press
     * brings back an identical one. What it does do is persist — so a control
     * that appeared not to work left one behind per press. The links add wrote
     * entries every reader silently skipped, and a resume accumulated a hundred
     * blank links that appeared the moment that was fixed.
     */
    const blanks: ResumeEdits = Array.from({ length: 5 }, (_, i) => ({
      kind: 'append' as const,
      ref: `add-${i}`,
      section: 'links' as const,
      author: 'candidate' as const,
      entry: { label: '', url: '' },
    }));

    const { saved, container } = renderRoute({
      result: RESUME,
      presentation: {
        template_id: 'harvard',
        edits: blanks,
        updated_at: '2026-07-30T00:00:00Z',
      },
    });
    await screen.findByText('Harvard');

    // Not on the page, and not merely hidden.
    expect(container.querySelectorAll('[data-path^="links."]')).toHaveLength(0);

    // And gone for good: the pruning is a change the document saves, so it does
    // not come back on the next reload.
    await waitForSaves(saved, 1);
    expect(saved[0]?.edits).toEqual([]);
  });

  it('carries the overlay across a template change, and stores the choice', async () => {
    /*
     * The overlay names resume fields, not template structure, so a switch
     * re-projects the same edits rather than migrating anything.
     *
     * It also has to be WRITTEN. A template is a presentation choice like the
     * typeface beside it, and while a save was a button a candidate could press
     * it afterwards; with no button, a template chosen and nothing else typed
     * would have had no way to be stored at all.
     */
    const { saved } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));
    await waitForSaves(saved, 1);

    // Editing a line brought the Style tab forward (#48), so the chooser is one
    // tab away — which is the feature working, not the test working around it.
    click(screen.getByRole('tab', { name: 'Templates' }));
    // A template that is not the one already applied — the cards mark the
    // current one with `aria-pressed`, and choosing it again changes nothing.
    click(
      screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.classList.contains('tcard') &&
            b.getAttribute('aria-pressed') === 'false',
        ) as HTMLElement,
    );

    expect(screen.queryByText('Improved API security.')).toBeNull();
    expect(screen.getByText('Designed NestJS microservices.')).toBeTruthy();

    await waitForSaves(saved, 2);
    expect(saved[1]?.template_id).not.toBe('harvard');
    // The typing went with it rather than being re-derived from the writer.
    expect(saved[1]?.edits).toEqual(saved[0]?.edits);
  });

  it('keeps a field the new template does not draw, and shows it again on return', async () => {
    /*
     * Data must not depend on the template. Harvard draws a skills group's
     * category and Executive does not, and the overlay used to be rebuilt only
     * from the fields on screen, so switching away deleted the edit for good.
     */
    const category = {
      kind: 'set',
      path: 'skills.0.category',
      value: 'Platform Engineering',
    } as const;
    const { saved } = renderRoute({
      result: RESUME,
      presentation: {
        template_id: 'harvard',
        edits: [category],
        updated_at: '2026-09-01T00:00:00Z',
      },
    });
    expect(await screen.findByText('Platform Engineering')).toBeTruthy();

    const card = (pressed: boolean, name?: RegExp) =>
      screen
        .getAllByRole('button')
        .find(
          (b) =>
            b.classList.contains('tcard') &&
            b.getAttribute('aria-pressed') === String(pressed) &&
            (!name || name.test(b.textContent ?? '')),
        ) as HTMLElement;

    click(screen.getByRole('tab', { name: 'Templates' }));
    /* Executive by name: it is a template that does NOT draw a skills
       group's category, which is the whole point of this test. */
    click(card(false, /Executive/));
    await waitFor(() =>
      expect(screen.queryByText('Platform Engineering')).toBeNull(),
    );
    await waitForSaves(saved, 1);
    expect(saved[0]?.template_id).not.toBe('harvard');
    expect(saved[0]?.edits).toContainEqual(category);

    click(card(false, /Harvard/));
    expect(await screen.findByText('Platform Engineering')).toBeTruthy();
    await waitForSaves(saved, 2);
    expect(saved[1]?.template_id).toBe('harvard');
    expect(saved[1]?.edits).toContainEqual(category);
  });

  it('offers a retry when the write fails, and keeps the edits', async () => {
    /*
     * The one state where saving becomes a control again. Autosave stops after
     * a failure rather than retrying on a timer — a server refusing writes
     * should be asked again when a person decides to — so a way to ask has to
     * exist, and the work must still be there to ask about.
     */
    const { saved } = renderRoute({ result: RESUME }, { failSave: true });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    const retry = await screen.findByRole(
      'button',
      { name: /not saved/i },
      // The failure has to make the round trip first, and under a full parallel
      // run that is slower than the default second.
      { timeout: 5000 },
    );
    expect(screen.getByText('Designed NestJS microservices.')).toBeTruthy();

    await waitForSaves(saved, 1);
    click(retry);
    await waitForSaves(saved, 2);
  });

  it('offers no editor for a run with no tailored resume', async () => {
    renderRoute({ status: 'writing', result: undefined });

    expect(await screen.findByText(/isn’t ready to edit yet/)).toBeTruthy();
    expect(screen.queryByLabelText('Resume templates')).toBeNull();
  });

  it('says so when the run cannot be loaded', async () => {
    const client: ResumeClient = {
      listRuns: async () => [],
      getRun: async () => {
        throw new Error('nope');
      },
      exportPdf: () => Promise.reject(new Error('not stubbed')),
      getRunJob: () => Promise.reject(new Error('not stubbed')),
      deleteRun: async () => {
        throw new Error('this fake deletes nothing');
      },
      archiveRun: async () => {
        throw new Error('this fake archives nothing');
      },
      renameRun: async () => {
        throw new Error('this fake renames nothing');
      },
      putPresentation: async () => {
        throw new Error('unreachable');
      },
    };
    render(
      <MemoryRouter initialEntries={['/resumes/r1/editor']}>
        <Routes>
          <Route
            path="/resumes/:id/editor"
            element={<EditResume client={client} />}
          />
        </Routes>
      </MemoryRouter>,
    );
    expect(await screen.findByText(/couldn’t load this resume/i)).toBeTruthy();
  });
});

describe('the export entitlement', () => {
  it('offers the formats the product can produce', async () => {
    renderRoute({ result: RESUME }, { plan: 'pro' });
    click(await screen.findByRole('button', { name: /Download/ }));

    expect(screen.getByText('PDF')).toBeTruthy();
    expect(screen.getByText('Plain text (.txt)')).toBeTruthy();
  });

  it('lists the format it cannot produce, disabled rather than hidden', async () => {
    // A candidate whose employer wants Word learns it here, instead of
    // searching the UI, then the docs, then support.
    renderRoute({ result: RESUME }, { plan: 'pro' });
    click(await screen.findByRole('button', { name: /Download/ }));

    const word = (await screen.findByText('Word (.docx)')).closest(
      '[role="menuitem"]',
    );
    expect(word?.getAttribute('aria-disabled')).toBe('true');
    expect(screen.getByText(/Not available yet/)).toBeTruthy();
  });

  it('routes an unentitled account to the plan rather than blocking silently', async () => {
    renderRoute({ result: RESUME }, { plan: 'free' });
    click(await screen.findByRole('button', { name: /Download/ }));

    /*
     * Both the wording and the destination come from the catalog. Hard-coding
     * `?plan=starter` here is what kept a link to a retired, unbuyable plan
     * passing its own test.
     */
    const unlock = cheapestPlanGranting('template_export')!;
    const link = screen.getByText(new RegExp(`See ${unlock.details.name}`));
    expect(link.getAttribute('href')).toBe(`/upgrade?plan=${unlock.id}`);
    expect(screen.queryByText('PDF')).toBeNull();
  });

  it('does not gate editing', async () => {
    const { saved } = renderRoute({ result: RESUME }, { plan: 'free' });
    await screen.findByText('Harvard');

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    // An account that cannot export can still edit, and what it edits is kept.
    await waitForSaves(saved, 1);
  });
});

describe('the editor names itself consistently', () => {
  it('is called the editor, not the designer', async () => {
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    expect(screen.queryByText('Design')).toBeNull();
    expect(screen.queryByText('Designer')).toBeNull();
  });

  it('shows the document without a title block or a duplicate back link', async () => {
    // The complaint this change exists for: four bands of chrome above the
    // document. The shell's own bar already carries the way out.
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(screen.queryByText('Back to the resume')).toBeNull();
    expect(container.querySelector('.section__head')).toBeNull();
  });

  it('keeps the save state and download together, at the foot of the control panel', async () => {
    /*
     * Rewritten three times, and the reason it keeps moving is worth recording.
     * #47 emptied the editor's bar down to the two verbs; #48 moved those into
     * the SHELL's top bar and deleted the bar outright; the shell then stopped
     * drawing a top bar at all, which left the requirement pointing at
     * somewhere that does not exist. They moved into the panel holding every
     * other control that acts on this document — first at its head, where they
     * sat inside the scrolling region and travelled off the top of a long Style
     * panel, and now pinned to its foot, outside the scroller.
     *
     * What survives every rewrite is the part that was always the point: the
     * two stay together, and nothing else joins them. One of them is no longer
     * an action — autosave left a report where the button was — but it occupies
     * the same slot, in the same row, at the same size, so the row does not
     * change shape as the document is saved.
     */
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const save = container.querySelector('.fmt__status') as HTMLElement;
    expect(save).toBeTruthy();
    const download = screen.getByRole('button', { name: /Download/ });
    // Adjacent, not merely both present: the download control brings its own
    // menu wrapper, so they are siblings rather than sharing a parent element.
    expect(save.nextElementSibling?.contains(download)).toBe(true);

    // In the panel, below the controls, and OUTSIDE the region that scrolls —
    // an action that scrolls out of its own panel is one you go looking for.
    const panel = screen.getByRole('region', { name: 'Document controls' });
    expect(panel.contains(save)).toBe(true);
    const tabs = screen.getAllByRole('tab')[0];
    expect(
      tabs.compareDocumentPosition(save) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(panel.querySelector('.side-panel__body')?.contains(save)).toBe(
      false,
    );

    // The editor still draws no bar of its own, and needs none from the shell.
    expect(container.querySelector('.fmt')).toBeNull();
    expect(
      screen.queryByRole('toolbar', { name: 'Document actions' }),
    ).toBeNull();
  });

  it('still announces the save state, now that nothing else carries it', async () => {
    /*
     * The assertion that was missing while this control moved three times, and
     * it matters more since it stopped being a control: the state is a glyph
     * and a tooltip, both purely visual, so the live region is the entire
     * non-visual account of whether a candidate's work is safe.
     */
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const panel = screen.getByRole('region', { name: 'Document controls' });
    const live = panel.querySelector('[role="status"]') as HTMLElement;
    expect(live).toBeTruthy();

    // It says what is shown, rather than drifting into its own wording.
    const status = container.querySelector('.fmt__status') as HTMLElement;
    expect(live.textContent).toBe(status.getAttribute('title'));
    // And it is not said twice: the glyph is hidden from the same reader.
    expect(status.getAttribute('aria-hidden')).toBe('true');
  });

  it('offers one control per action — no print beside the PDF, and no email', async () => {
    /*
     * The reference this panel was modelled on offers Download, Print and
     * Email. This product's page-accurate PDF IS the print path, so both would
     * be two controls for one action; and there is no email feature at all,
     * which `template-editing` already forbids advertising.
     */
    renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(screen.queryByRole('button', { name: /print/i })).toBeNull();
    expect(screen.queryByRole('button', { name: /email/i })).toBeNull();
  });

  it('reaches the controls without tabbing through the document', async () => {
    /*
     * The panel follows the resume in the markup so that reading order, tab
     * order and visual order agree — which puts every editable field between a
     * keyboard and the controls. This is the way back.
     */
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const skip = screen.getByRole('link', {
      name: /skip to document controls/i,
    });
    const panel = screen.getByRole('region', { name: 'Document controls' });
    expect(skip.getAttribute('href')).toBe(`#${panel.id}`);
    // A focus target, or the link lands somewhere focus cannot follow.
    expect(panel.getAttribute('tabindex')).toBe('-1');

    // The skip link comes first; the panel comes after the document.
    const canvas = container.querySelector('.designer__canvas') as HTMLElement;
    expect(
      canvas.compareDocumentPosition(panel) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('puts no instructional line above the document', async () => {
    // The guidance for formatting a line now sits in the rail's section, where
    // the controls appear — so the line between the bar and the document that
    // used to explain it is gone.
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    expect(container.querySelector('.designer__hint')).toBeNull();
    expect(screen.queryByText(/then format it above/i)).toBeNull();
    // …and the instruction itself is in the rail, not above the canvas.
    const rail = container.querySelector('.rail') as HTMLElement;
    expect(within(rail).getByText(/click any line/i)).toBeTruthy();
  });
});

describe('the template rail', () => {
  it('reads choose → describe → reassure, the last one closed', async () => {
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    const rail = container.querySelector('.rail') as HTMLElement;
    const order = Array.from(
      rail.querySelectorAll('.rail__grid, .rail__desc'),
    ).map((el) => el.className.split(' ')[0]);
    expect(order).toEqual(['rail__grid', 'rail__desc']);
    // The reassurance no longer occupies the rail at all (#48): the panel is
    // gone and the guarantees sit behind each card's badge. The rail's own
    // suite asserts what operating it shows.
    expect(rail.querySelector('details')).toBeNull();
    expect(rail.querySelector('.tcard__cols')).toBeTruthy();
  });

  it('marks the selected template and describes that one', async () => {
    const { container } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');
    // Scoped to the card: each card now also carries a badge button naming its
    // template, so `/Harvard/` alone matches two controls.
    const card = screen
      .getAllByRole('button')
      .find((b) => b.classList.contains('tcard')) as HTMLElement;
    expect(card.getAttribute('aria-pressed')).toBe('true');
    expect(container.querySelector('.rail__desc')?.textContent).toMatch(
      /single-column/i,
    );
  });

  it('renders the catalog when the templates request fails', async () => {
    // The editor has to open either way; an empty rail is not a fallback.
    renderRoute(
      { result: RESUME },
      { templates: () => Promise.reject(new Error('offline')) },
    );
    expect(await screen.findByText('Harvard')).toBeTruthy();
  });

  it('renders the served list, in the served order', async () => {
    renderRoute(
      { result: RESUME },
      {
        templates: async () => [
          {
            id: 'harvard' as const,
            name: 'Harvard',
            description: 'Served description.',
            page: 'letter',
            columns: 1,
            ats: ['Single column'],
            badge: 'Popular',
          },
        ],
      },
    );
    expect(await screen.findByText('Popular')).toBeTruthy();
    expect(screen.getByText('Served description.')).toBeTruthy();
  });
});

/**
 * The editor's own way back, pinned.
 *
 * This screen has no header band by design — a second "back" link was removed
 * from it for being chrome above the document — which left the rail as the only
 * exit, and the rail collapses to 5rem. On a resume long enough to scroll, a
 * candidate two pages down had the document, the panel, and nothing that went
 * anywhere.
 */
describe('the way back off the editor', () => {
  it('returns to the preview of the resume it is editing', async () => {
    /*
     * Named for the DESTINATION rather than "Back": a page of these announces
     * itself identically otherwise, and the browser's own back button already
     * means "wherever I was".
     *
     * "Preview", not "Resume". The resume is what the whole editor is about, so
     * a control labelled with the subject of the page it sits on says nothing
     * about where pressing it lands. `/resumes/:id` is the preview — its stage
     * is already labelled "Resume preview".
     */
    renderRoute({ result: RESUME });
    const back = await screen.findByRole('link', { name: /back to preview/i });
    expect(back.getAttribute('href')).toBe('/resumes/r1');
  });

  it('is fixed, so it cannot scroll away', () => {
    /*
     * jsdom lays nothing out, so the assertion is the property that produces
     * it: the control is `position: fixed` in the stylesheet, docked to the
     * rail's own width token so collapsing the rail carries it across rather
     * than needing a second value kept in step.
     */
    const css = readFileSync(
      join(dirname(fileURLToPath(import.meta.url)), '..', 'shell', 'shell.css'),
      'utf8',
    );
    const rule = css.slice(css.indexOf('.float-back {'));
    const body = rule.slice(0, rule.indexOf('}'));
    expect(body).toMatch(/position:\s*fixed/);
    expect(body).toMatch(/--sidebar-w/);
  });
});

/**
 * Naming the document from the editor.
 *
 * The library card can rename it too, and the two must not be two designs of
 * one idea — nor two answers to "what is this document called". They share
 * `RenameDialog` and `documentTitle` precisely so they cannot drift.
 */
describe('naming the document from the editor', () => {
  it('renames through the same dialog the library card opens', async () => {
    const { renames } = renderRoute({ result: RESUME });
    await screen.findByText('Harvard');

    fireEvent.click(
      screen.getByRole('button', { name: 'Rename this document' }),
    );
    fireEvent.change(await screen.findByLabelText('Name'), {
      target: { value: 'Acme, second attempt' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() =>
      expect(renames).toEqual([{ runId: 'r1', name: 'Acme, second attempt' }]),
    );
  });

  it('offers the derived title as the placeholder, the way the card does', async () => {
    /*
     * The same question — what is this document called — answered by the same
     * helper. An editor that derived its own answer is how a resume started
     * from a blank page came to be announced as "Tailored resume" on one screen
     * and something else on another.
     */
    renderRoute({
      result: RESUME,
      origin: 'scratch',
      created_at: '2026-09-11T10:00:00.000Z',
    });
    await screen.findByText('Harvard');

    fireEvent.click(
      screen.getByRole('button', { name: 'Rename this document' }),
    );

    const field = (await screen.findByLabelText('Name')) as HTMLInputElement;
    expect(field.value).toBe('');
    expect(field.placeholder).toMatch(/^Resume — /);
  });

  it('clears the name back to the derived title', async () => {
    const { renames } = renderRoute({ result: RESUME, name: 'Temporary' });
    await screen.findByText('Harvard');

    fireEvent.click(
      screen.getByRole('button', { name: 'Rename this document' }),
    );
    const field = (await screen.findByLabelText('Name')) as HTMLInputElement;
    /* Seeded with the STORED name, so a rename starts from what it is called
       rather than from an empty box. */
    expect(field.value).toBe('Temporary');

    fireEvent.change(field, { target: { value: '' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save' }));

    await waitFor(() => expect(renames).toEqual([{ runId: 'r1', name: '' }]));
  });
});
