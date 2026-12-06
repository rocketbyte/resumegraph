import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
} from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { cheapestPlanGranting, resolveTemplates } from '@resumegraph/core';
import type {
  PutPresentationRequest,
  ResumePresentation,
  RunView,
  UsageView,
} from '@resumegraph/core';
import type { AccountClient, ResumeClient, TemplateClient } from '../api.js';
import { EditResume } from './EditResume.js';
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
    const { saved } = renderRoute({ result: RESUME });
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

    await waitFor(
      () =>
        expect(saved.at(-1)?.section_spacing).toEqual([
          { section: 'summary', space: 's2' },
        ]),
      { timeout: 5000 },
    );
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
            b.closest('li') !== null &&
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

  it('stores a photo chosen in the portrait slot inline, and stores its removal', async () => {
    const { saved } = renderRoute({
      result: RESUME,
      presentation: {
        template_id: 'portrait',
        edits: [],
        updated_at: '2026-07-31T00:00:00Z',
      },
    });
    const pick = await screen.findByLabelText('Add a photo', {
      selector: 'input',
    });

    fireEvent.change(pick, {
      target: { files: [new File(['jpeg'], 'me.jpg', { type: 'image/jpeg' })] },
    });

    await waitForSaves(saved, 1);
    // Held in the document itself: nothing is uploaded anywhere.
    expect(saved[0]?.photo).toMatch(/^data:image\/jpeg;base64,/);

    click(await screen.findByRole('button', { name: 'Remove photo' }));

    await waitForSaves(saved, 2);
    expect(saved[1]?.photo).toBeUndefined();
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
});
