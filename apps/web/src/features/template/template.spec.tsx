import {
  act,
  fireEvent,
  cleanup,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { FieldRegistryProvider } from '@cvgs/resume-templates';
import {
  type ResumeEdits,
  applyPresentation,
  DEFAULT_TEMPLATE_ID,
  INK_COLORS,
  type DocumentStyle,
  type ResumeFormats,
  type ResumeObject,
} from '@cvgs/core';
import {
  TEMPLATE_RENDERERS,
  DocumentAuthoringProvider,
  DocumentPresentationProvider,
  ZOOM_SETTLE_MS,
  preloadEditingLayer,
} from '@cvgs/resume-templates';
import { presentedResume } from '@cvgs/resume-templates';
import { TemplateEditor } from './TemplateEditor.js';
import { editsFromFields, valuesFromRegistry } from './serialize.js';

/**
 * The Harvard document and the editing affordances over it.
 *
 * Everything here is asserted through the rendered document rather than through
 * Craft.js internals: what matters is that the page is right and that clicking
 * into it does not move anything.
 */

/**
 * Select a field the way the browser does — Craft.js binds selection to
 * `mousedown`, not `click` — retrying until the field's own INPUT appears.
 *
 * `reveals` names something that exists only while the field is selected. For a
 * bullet list that is the textarea's label and not its add/remove controls:
 * since `document-collections` (#57) those are present whenever the document is
 * authorable and merely hidden until hover, so waiting on one would prove
 * nothing about selection.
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

/** Craft.js commits prop writes through its own store; flush them. */
function click(element: Element | HTMLElement) {
  act(() => {
    fireEvent.click(element);
  });
}

function resume(overrides: Partial<ResumeObject> = {}): ResumeObject {
  return {
    name: 'Starlin Gil Cruz',
    contact: { email: 'me@example.com', location: 'Santo Domingo, DO' },
    links: [{ label: 'GitHub', url: 'github.com/example' }],
    custom_sections: [],
    section_headings: {},
    achievements: [],
    courses: [],
    passions: [],
    languages: [],
    headline: 'Senior Software Engineer',
    summary: 'Ten years building backend platforms.',
    skills: [{ category: 'Backend', items: ['Node.js', 'TypeScript'] }],
    experience: [
      {
        company: 'Doral Health',
        title: 'Senior Software Engineer',
        start: '2024-02',
        end: 'Present',
        bullets: ['Designed NestJS microservices.', 'Improved API security.'],
        tech: ['NestJS'],
      },
    ],
    education: [{ school: 'UTESA', degree: 'BSc', field: 'Software' }],
    certifications: [],
    ...overrides,
  };
}

/**
 * The document under a presentation. Presentation arrives by CONTEXT, never as
 * a node prop — Craft freezes node props at mount, so a prop here would test a
 * mechanism the app does not use.
 */
function renderPresented(
  data: ResumeObject,
  presentation: { style?: DocumentStyle; formats?: ResumeFormats },
) {
  const { Document } = TEMPLATE_RENDERERS[DEFAULT_TEMPLATE_ID];
  return render(
    <DocumentPresentationProvider {...presentation}>
      <FieldRegistryProvider enabled>
        <Document resume={data} />
      </FieldRegistryProvider>
    </DocumentPresentationProvider>,
  );
}

/** The document alone, with no editor chrome — for structural assertions. */
function renderDocument(data: ResumeObject) {
  const { Document } = TEMPLATE_RENDERERS[DEFAULT_TEMPLATE_ID];
  return render(
    <FieldRegistryProvider enabled>
      <Document resume={data} />
    </FieldRegistryProvider>,
  );
}

/** The same document, mounted as AUTHORABLE — which is what offers empty fields. */
function renderEditableDocument(data: ResumeObject) {
  const { Document } = TEMPLATE_RENDERERS[DEFAULT_TEMPLATE_ID];
  return render(
    <DocumentAuthoringProvider
      value={{ base: data, edits: [], onEditsChange: () => undefined }}
    >
      <FieldRegistryProvider enabled>
        <Document resume={data} />
      </FieldRegistryProvider>
    </DocumentAuthoringProvider>,
  );
}

describe('the Harvard document', () => {
  it('renders the sections the resume populates', () => {
    renderDocument(resume());
    expect(screen.getByText('Professional Summary')).toBeTruthy();
    expect(screen.getByText('Experience')).toBeTruthy();
    expect(screen.getByText('Education')).toBeTruthy();
    expect(screen.getByText('Technical Skills')).toBeTruthy();
  });

  it('omits a section the resume has no data for', () => {
    renderDocument(resume({ education: [], skills: [], certifications: [] }));
    expect(screen.queryByText('Education')).toBeNull();
    expect(screen.queryByText('Technical Skills')).toBeNull();
    expect(screen.queryByText('Certifications')).toBeNull();
  });

  it('is a single column with no table and no image', () => {
    const { container } = renderDocument(resume());
    expect(container.querySelector('table')).toBeNull();
    expect(container.querySelector('img')).toBeNull();
  });

  it('leaves no stray separator when a contact detail is missing', () => {
    // The separator is drawn by CSS between siblings, so an absent email cannot
    // leave a bar behind it — there is simply one fewer sibling.
    const { container } = renderDocument(
      resume({ contact: { location: 'Santo Domingo, DO' } }),
    );
    const items = container.querySelectorAll('.tpl-harvard__contact-item');
    expect(items).toHaveLength(2); // location + the one link
    expect(container.textContent).not.toContain('|');
  });

  it('makes a link an anchor, so the PDF carries a clickable address', () => {
    /*
     * The export needs no PDF library for this: printing emits a Link
     * annotation from `<a href>` in the markup, and the editor clears its
     * selection before `beforeprint` so what prints is this — the unselected,
     * plain-semantic rendering.
     */
    const { container } = renderDocument(
      resume({
        links: [
          { label: 'LinkedIn', url: 'https://linkedin.com/in/example' },
          { label: 'GitHub', url: 'https://github.com/example' },
        ],
      }),
    );
    const anchors = [...container.querySelectorAll('.tpl-harvard__head a')];
    expect(anchors.map((a) => [a.textContent, a.getAttribute('href')])).toEqual(
      [
        ['LinkedIn', 'https://linkedin.com/in/example'],
        ['GitHub', 'https://github.com/example'],
      ],
    );
    // Opened in readers this product does not control.
    for (const a of anchors)
      expect(a.getAttribute('rel')).toBe('noopener noreferrer');
  });

  it('offers every contact detail to fill, but prints only the filled ones', () => {
    /*
     * A resume whose writer produced no phone number rendered no phone number,
     * and there was nothing on the page saying one belonged there — so the
     * candidate could not add it. In the editor all three are offered; on
     * paper, only what was written survives.
     */
    const bare = resume({ contact: { email: 'me@example.com' }, links: [] });

    const read = renderDocument(bare);
    expect(
      read.container.querySelectorAll('.tpl-harvard__contact-item'),
    ).toHaveLength(1);
    read.unmount();

    const edited = renderEditableDocument(bare);
    expect(
      edited.container.querySelectorAll('.tpl-harvard__contact-item'),
    ).toHaveLength(3);
    /*
     * And each empty one says what belongs in it — as an ATTRIBUTE the
     * stylesheet draws, never as text. A placeholder that were text would print
     * into the PDF and be read by a parser as the candidate's actual answer.
     */
    const guided = [
      ...edited.container.querySelectorAll('.tpl-harvard__head [data-empty]'),
    ].map((el) => el.getAttribute('data-placeholder'));
    // The fixture carries only an email, so the other two are the guided ones.
    expect(guided).toEqual(['City, Country', 'Phone number']);
    expect(edited.container.textContent).not.toContain('Phone number');
  });

  it('gives an empty keyword list a body to click on', () => {
    /*
     * An inline list is one run of text, so an EMPTY one is a span with no
     * text and therefore no width. A skills group the candidate had just added
     * drew its category, a colon, and then nothing at all: there was no way to
     * see that the skills went there and nothing with an area to click, so the
     * group could be named and never filled in.
     *
     * The guidance is what gives it a body — and, like every other placeholder
     * here, it is an ATTRIBUTE the stylesheet draws rather than text, so it
     * cannot print into the PDF or be read back as the candidate's answer.
     */
    const { container } = renderEditableDocument(
      resume({ skills: [{ category: '', items: [] }] }),
    );
    const list = container.querySelector('[data-path="skills.0.items"]');
    expect(list?.getAttribute('data-empty')).toBe('true');
    expect(list?.getAttribute('data-placeholder')).toBe(
      'Skills, separated by commas',
    );
    expect(container.textContent).not.toContain('separated by commas');
  });

  it('records no edit for a field it merely offered', () => {
    /*
     * The cost of offering an empty field, and the reason `sameValue` treats an
     * absent value and a blank one as the same thing. Without that, opening the
     * editor on a resume with no phone number wrote `{set contact.phone ''}`
     * into the overlay — a document nobody had touched was dirty, and autosave
     * stored it.
     */
    const { reported } = renderEditor(
      resume({ contact: { email: 'me@example.com' }, links: [] }),
    );
    expect(reported.at(-1) ?? []).toEqual([]);
  });

  it('marks a date that ends before it starts, and says why', () => {
    /*
     * `GUIDE` tells the WRITER to date a resume correctly and nothing told the
     * candidate. The editor lets them add a role, drag it anywhere and type any
     * date into it, so a resume could be exported with a role that ends before
     * it starts and the first reader to notice was the recruiter.
     */
    const { container } = renderEditor(
      resume({
        experience: [
          {
            company: 'Acme',
            title: 'SRE',
            start: '2024-06',
            end: '2024-01',
            bullets: ['Did it.'],
            tech: [],
          },
        ],
      }),
    );

    const start = container.querySelector('[data-path="experience.0.start"]');
    expect(start?.getAttribute('data-issue')).toBe('ends-before-start');
    // Said in words, not only drawn — and as an attribute, never a text node.
    expect(start?.getAttribute('title')).toMatch(/ends before it starts/i);
  });

  it('marks an entry that is out of reverse-chronological order', () => {
    const { container } = renderEditor(
      resume({
        experience: [
          {
            company: 'Old',
            title: 'A',
            start: '2019-01',
            end: '2020-01',
            bullets: ['x'],
            tech: [],
          },
          {
            company: 'New',
            title: 'B',
            start: '2024-02',
            end: 'Present',
            bullets: ['y'],
            tech: [],
          },
        ],
      }),
    );

    // The LATER entry is the one in the wrong place.
    expect(
      container
        .querySelector('[data-path="experience.1.start"]')
        ?.getAttribute('data-issue'),
    ).toBe('out-of-order');
    expect(
      container
        .querySelector('[data-path="experience.0.start"]')
        ?.getAttribute('data-issue'),
    ).toBeNull();
  });

  it('says nothing about a resume that reads correctly', () => {
    const { container } = renderEditor(
      resume({
        experience: [
          {
            company: 'New',
            title: 'B',
            start: '2024-02',
            end: 'Present',
            bullets: ['y'],
            tech: [],
          },
          {
            company: 'Old',
            title: 'A',
            start: '2019-01',
            end: '2020-01',
            bullets: ['x'],
            tech: [],
          },
        ],
      }),
    );
    expect(container.querySelectorAll('[data-issue]')).toHaveLength(0);
  });

  it('judges a REORDERED document by what is drawn, not by its paths', () => {
    /*
     * The case the first implementation got wrong, and the one the feature
     * exists for — a candidate drags their history into the wrong order and is
     * told nothing.
     *
     * A path follows the JOB, not the position: a reordered resume renders
     * `experience.2` in first place and its fields keep saying `experience.2.*`
     * so a stored edit follows the role. So the index says where an entry
     * STARTED, and reverse-chronological is a claim about where it is NOW.
     * Walking the paths by number compared entries in an order nobody was
     * looking at, and reported nothing on exactly the document that needed it.
     */
    const role = (company: string, start: string, end: string) => ({
      company,
      title: 'Engineer',
      start,
      end,
      bullets: ['x'],
      tech: [],
    });
    const base = resume({
      experience: [
        role('Doral', '2024-01', 'Present'),
        role('Bestda', '2023-03', '2024-03'),
        role('Digital', '2022-02', '2023-03'),
      ],
    });
    /* Dragged into OLDEST-first, which is what a recruiter does not want. */
    const reordered = [
      {
        kind: 'reorder',
        section: 'experience',
        order: [{ base: 2 }, { base: 1 }, { base: 0 }],
      },
    ] as unknown as ResumeEdits;

    const { container } = render(
      <TemplateEditor
        templateId={DEFAULT_TEMPLATE_ID}
        base={base}
        presented={presentedResume(base, reordered)}
        onEditsChange={() => undefined}
        onSelectionChange={() => undefined}
        structural={reordered}
        onStructuralChange={() => undefined}
      />,
    );

    /* Scoped to experience: the fixture carries education dates too. */
    const rows = [
      ...container.querySelectorAll(
        '[data-path^="experience."][data-path$=".start"]',
      ),
    ].map((el) => `${el.textContent}:${el.getAttribute('data-issue') ?? 'ok'}`);
    /* The paths run 2, 1, 0 — the marking follows the page, not the numbers. */
    expect(rows).toEqual([
      '2022-02:ok',
      '2023-03:out-of-order',
      '2024-01:out-of-order',
    ]);
  });

  it('never marks the read-only document', () => {
    /*
     * The marking is editor chrome. The preview and the export renderer mount
     * no provider, so a resume that would be marked in the editor prints
     * exactly as it printed before — no attribute a reader of the exported file
     * could mistake for content.
     */
    const { container } = renderDocument(
      resume({
        experience: [
          {
            company: 'Acme',
            title: 'SRE',
            start: '2024-06',
            end: '2024-01',
            bullets: ['Did it.'],
            tech: [],
          },
        ],
      }),
    );
    expect(container.querySelectorAll('[data-issue]')).toHaveLength(0);
    expect(container.innerHTML).not.toMatch(/ends before it starts/i);
  });

  it('gives a job its place, beside the employer', () => {
    /*
     * The experience entry drew an empty slot beside the employer — sized by
     * the grid, permanently blank — because `Experience` had no `location` to
     * put in it. Every resume printed a blank quarter beside every job and no
     * candidate could type there.
     *
     * Place on the employer's line, dates on the role's, which is how a real
     * resume sets it: `Doral Health & Wellness  New York, NY` over
     * `Senior Software Engineer  Feb 2024 – Present`.
     */
    const { container } = renderDocument(
      resume({
        experience: [
          {
            company: 'Doral Health & Wellness',
            title: 'Senior Software Engineer',
            location: 'New York, NY',
            start: '2024-02',
            end: 'Present',
            bullets: ['Shipped it.'],
            tech: [],
          },
        ],
      }),
    );

    // Scoped by PATH, because the education entry uses the same classes.
    const head = container
      .querySelector('[data-path="experience.0.company"]')
      ?.closest('.tpl-harvard__entry-head');
    expect(head?.querySelector('.tpl-harvard__where')?.textContent).toBe(
      'New York, NY',
    );
    expect(head?.querySelector('.tpl-harvard__dates')?.textContent).toBe(
      '2024-02 – Present',
    );
    // A field, not a printed string: it addresses its own path.
    const paths = [...(head?.querySelectorAll('[data-path]') ?? [])].map((el) =>
      el.getAttribute('data-path'),
    );
    expect(paths).toContain('experience.0.location');
  });

  it('sets a job and a qualification the same way round', () => {
    /*
     * The two entries used to be deliberately opposite — dates beside the
     * employer, place beside the school — on the argument that a role is
     * identified by its dates. The reference resume sets both the same way, so
     * both are set the same way here. Asserted, because "the same" is the
     * whole claim and each entry is built by its own component.
     */
    const { container } = renderDocument(
      resume({
        experience: [
          {
            company: 'Acme',
            title: 'SRE',
            location: 'Miami, FL',
            start: '2020-01',
            end: 'Present',
            bullets: ['Did it.'],
            tech: [],
          },
        ],
        education: [
          { school: 'UTESA', degree: 'BSc', location: 'Santo Domingo' },
        ],
      }),
    );

    const slotOrder = (path: string) => {
      const head = container
        .querySelector(`[data-path="${path}"]`)
        ?.closest('.tpl-harvard__entry-head');
      return [...(head?.children ?? [])]
        .map((el) => el.className)
        .filter((c) => c.startsWith('tpl-harvard__'));
    };

    expect(slotOrder('experience.0.company')).toEqual(
      slotOrder('education.0.school'),
    );
  });

  it('gives a qualification its place and its dates, both editable', () => {
    /*
     * The education entry drew an empty slot beside the school and printed its
     * dates as a joined string — so there was nowhere to say WHERE a degree was
     * taken, and no field to type dates into when the writer had missed them.
     * Where goes on the school's line, when on the qualification's.
     */
    const { container } = renderDocument(
      resume({
        education: [
          {
            school: 'EOI',
            degree: "Master's Degree in Business Intelligence",
            location: 'Madrid, Spain',
            start: 'Oct 2018',
            end: 'Oct 2019',
          },
        ],
      }),
    );

    // Scoped by PATH, because the experience entry above uses the same classes.
    const head = container
      .querySelector('[data-path="education.0.school"]')
      ?.closest('.tpl-harvard__entry-head');
    expect(head?.querySelector('.tpl-harvard__where')?.textContent).toBe(
      'Madrid, Spain',
    );
    expect(head?.querySelector('.tpl-harvard__dates')?.textContent).toBe(
      'Oct 2018 – Oct 2019',
    );
    // Both are fields, not printed strings: each addresses its own path.
    const paths = [...(head?.querySelectorAll('[data-path]') ?? [])].map((el) =>
      el.getAttribute('data-path'),
    );
    expect(paths).toContain('education.0.location');
    expect(paths).toContain('education.0.start');
    expect(paths).toContain('education.0.end');
  });

  it('prints no lone dash for a qualification with no dates', () => {
    // The separator is real text, so it belongs only where there is a range.
    const { container } = renderDocument(
      resume({ education: [{ school: 'UTESA', degree: 'BSc' }] }),
    );
    const head = container
      .querySelector('[data-path="education.0.school"]')
      ?.closest('.tpl-harvard__entry-head');
    expect(head?.querySelector('.tpl-harvard__dates')?.textContent).toBe('');
  });

  it('renders a skill group inline, with no rating and no years', () => {
    const { container } = renderDocument(resume());
    const group = container.querySelector('.tpl-harvard__skill-group');
    expect(group?.textContent).toContain('Backend');
    expect(group?.textContent).toContain('Node.js, TypeScript');
    expect(container.querySelector('meter')).toBeNull();
    expect(container.querySelector('progress')).toBeNull();
  });

  it('reads a skill group as one line a parser can extract', () => {
    /*
     * The ATS test, and the reason this section is flowing text rather than a
     * table. What matters is the string that comes out: category, colon, a
     * SPACE, then the skills, in document order. The space used to be
     * `column-gap` between two grid cells, which a parser cannot see — it takes
     * the words in order and reads "Backend:Node.js".
     */
    const { container } = renderDocument(
      resume({
        skills: [
          { category: 'Backend', items: ['Node.js', 'TypeScript'] },
          { category: 'Cloud & DevOps', items: ['AWS'] },
        ],
      }),
    );

    const groups = [...container.querySelectorAll('.tpl-harvard__skill-group')];
    expect(groups.map((g) => g.textContent)).toEqual([
      'Backend: Node.js, TypeScript',
      'Cloud & DevOps: AWS',
    ]);
  });

  it('renders every bullet as a list item', () => {
    const { container } = renderDocument(resume());
    expect(container.querySelectorAll('.tpl-bullet')).toHaveLength(2);
  });
});

/** The editor, with the reporting bridge that produces the overlay. */
function renderEditor(data: ResumeObject) {
  const reported: unknown[] = [];
  const view = render(
    <TemplateEditor
      templateId={DEFAULT_TEMPLATE_ID}
      base={data}
      presented={data}
      onEditsChange={(edits) => reported.push(edits)}
      onSelectionChange={() => undefined}
      /*
       * Supplied because the app always supplies it. Its presence is what makes
       * a document AUTHORABLE — `document-collections` (#57) — and an editor
       * without it can edit text but not structure, which is a state no screen
       * in this product mounts.
       */
      structural={[]}
      onStructuralChange={() => undefined}
    />,
  );
  return { ...view, reported };
}

/**
 * What POINTING at the document costs.
 *
 * Craft.js keeps a node's `selected` and `hovered` flags in the same map as its
 * props, so the node map gets a new identity when the pointer crosses a field.
 * Both of the editor's subscribers used to read that map as their change
 * signal, so moving the mouse across a resume — and clicking into any line of
 * it — re-diffed every node into an overlay and re-measured every page. A
 * candidate reported it as the editor stuttering when they clicked a field.
 *
 * These tests are about COST, so they count work rather than assert a rendering.
 * That is the only way to state the defect: nothing was ever visibly wrong,
 * which is exactly why it survived.
 */
describe('pointing at the document', () => {
  /**
   * Counts every layout measurement — which is what a repagination is made of.
   *
   * `globalThis.Element`, because this file imports Craft's `<Element>` under
   * that name and patching the component's prototype counts nothing at all.
   */
  function countingRects() {
    const proto = globalThis.Element.prototype;
    const real = proto.getBoundingClientRect;
    let reads = 0;
    proto.getBoundingClientRect = function (this: globalThis.Element) {
      reads += 1;
      return real.call(this);
    };
    return {
      get reads() {
        return reads;
      },
      reset: () => {
        reads = 0;
      },
      restore: () => {
        proto.getBoundingClientRect = real;
      },
    };
  }

  /** The editor, mounted and settled, with both kinds of work counted. */
  async function settled() {
    const data = resume();
    const rects = countingRects();
    let reports = 0;
    render(
      <TemplateEditor
        templateId={DEFAULT_TEMPLATE_ID}
        base={data}
        presented={data}
        onEditsChange={() => {
          reports += 1;
        }}
        onSelectionChange={() => undefined}
        structural={[]}
        onStructuralChange={() => undefined}
      />,
    );
    // Mounting legitimately reports and paginates once; this is about what
    // happens AFTER the document is on screen.
    await act(async () => {
      await new Promise((r) => setTimeout(r, ZOOM_SETTLE_MS + 20));
    });
    rects.reset();
    const from = reports;
    return {
      rects,
      get reports() {
        return reports - from;
      },
    };
  }

  it('costs nothing to move the pointer across a field', async () => {
    const work = await settled();
    await act(async () => {
      fireEvent.mouseOver(screen.getByText('UTESA'));
      await Promise.resolve();
    });

    expect(work.reports).toBe(0);
    expect(work.rects.reads).toBe(0);
    work.rects.restore();
  });

  it('costs nothing to click into one', async () => {
    const work = await settled();
    await act(async () => {
      // Craft binds selection to `mousedown`, not `click`.
      fireEvent.mouseDown(screen.getByText('UTESA'));
      await Promise.resolve();
    });

    // Selecting is not editing: the overlay has not changed, and a field
    // occupies the same box whether or not it is being typed into, so there is
    // nothing to re-measure either.
    expect(work.reports).toBe(0);
    expect(work.rects.reads).toBe(0);
    work.rects.restore();
  });

  it('still reports and re-measures when the text actually changes', async () => {
    const work = await settled();
    await selectField('UTESA', /education\.0\.school/);
    work.rects.reset();
    const field = screen.getByLabelText('education.0.school');

    await act(async () => {
      field.textContent = 'UTESA Nueva';
      fireEvent.input(field);
      await Promise.resolve();
    });
    // The node throttles its prop write; wait for it to land.
    await waitFor(() => expect(work.reports).toBeGreaterThan(0));

    expect(work.rects.reads).toBeGreaterThan(0);
    work.rects.restore();
  });
});

describe('the view zoom', () => {
  /*
   * Asserted HERE, in the app, and not only in the library.
   *
   * The control was written, unit-tested and shipped switched off: the editor
   * never passed `maxZoom`, so `PagedSheet` took its default of 1 and rendered
   * nothing. Every test that existed still passed, because they all tested the
   * library in isolation. This is the one that would have caught it — the
   * question it asks is whether the editor turns the feature ON.
   */
  it('is offered in the editor', () => {
    renderEditor(resume());
    expect(screen.getByRole('group', { name: /view zoom/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /zoom in/i })).toBeTruthy();
    expect(screen.getByRole('button', { name: /zoom out/i })).toBeTruthy();
  });

  it('changes what the page is drawn at, and says so', () => {
    const { container } = renderEditor(resume());
    const pages = container.querySelector('.tpl-pages') as HTMLElement;
    const before = pages.style.zoom;

    click(screen.getByRole('button', { name: /zoom in/i }));

    expect(pages.style.zoom).not.toBe(before);
    expect(
      screen.getByRole('button', { name: /reset to fit/i }).textContent,
    ).toMatch(/%$/);
  });

  it('eases rather than jumps, from one definition of how long', () => {
    /*
     * The CSS duration and the pause pagination takes are the same fact, so the
     * component supplies both from one constant. Two numbers would be two
     * places to disagree — and disagreeing means either a visible jump at the
     * end of the ease, or a measurement taken while the page is still moving.
     */
    const { container } = renderEditor(resume());
    const pages = container.querySelector('.tpl-pages') as HTMLElement;
    expect(pages.style.getPropertyValue('--zoom-ms')).toBe(
      `${ZOOM_SETTLE_MS}ms`,
    );
  });

  it('does not touch the document', () => {
    // A view zoom is how somebody is LOOKING at the resume. Nothing it does may
    // reach the overlay, or it would become part of what an employer receives.
    const { reported } = renderEditor(resume());
    const before = reported.length;
    click(screen.getByRole('button', { name: /zoom in/i }));
    expect(reported.length).toBe(before);
  });
});

describe('editing a bullet list', () => {
  it('shows plain text until the list is selected', async () => {
    const { container } = renderEditor(resume());

    expect(container.querySelectorAll('textarea')).toHaveLength(0);

    await selectField(
      'Designed NestJS microservices.',
      /experience\.0\.bullets/,
    );
    await waitFor(() =>
      expect(container.querySelectorAll('textarea').length).toBeGreaterThan(0),
    );
  });

  it('adds a bullet after the one whose control was used', async () => {
    const { container } = renderEditor(resume());
    await selectField(
      'Designed NestJS microservices.',
      /experience\.0\.bullets/,
    );

    click(await screen.findByLabelText('Add a bullet after 1'));
    expect(container.querySelectorAll('.tpl-bullet')).toHaveLength(3);
  });

  it('removes the bullet whose control was used', async () => {
    const { container } = renderEditor(resume());
    await selectField('Improved API security.', /experience\.0\.bullets/);

    click(await screen.findByLabelText('Remove bullet 1'));
    const remaining = container.querySelectorAll('.tpl-bullet');
    expect(remaining).toHaveLength(1);
    expect(
      within(remaining[0] as HTMLElement).getByRole('textbox'),
    ).toHaveProperty('value', 'Improved API security.');
  });

  it('refuses to remove the last bullet, and says why', async () => {
    const one = resume({
      experience: [
        { ...resume().experience[0], bullets: ['The only bullet.'] },
      ],
    });
    const { container } = renderEditor(one);
    await selectField('The only bullet.', /experience\.0\.bullets/);

    const remove = (await screen.findByLabelText(
      'Remove bullet 1',
    )) as HTMLButtonElement;
    expect(remove.disabled).toBe(true);
    expect(remove.title).toMatch(/at least one bullet/i);

    click(remove);
    expect(container.querySelectorAll('.tpl-bullet')).toHaveLength(1);
  });

  it('records what the candidate types into a bullet', async () => {
    // The primary interaction. Craft.js throttles its UNDO history, not the
    // state write, so the field stays controlled and every keystroke lands.
    const { container, reported } = renderEditor(resume());
    await selectField('Improved API security.', /experience\.0\.bullets/);
    await waitFor(() =>
      expect(container.querySelectorAll('.tpl-bullet textarea')).toHaveLength(
        2,
      ),
    );

    const field = container.querySelectorAll(
      '.tpl-bullet textarea',
    )[1] as HTMLTextAreaElement;
    act(() => {
      fireEvent.change(field, { target: { value: 'Hardened the API.' } });
    });

    await waitFor(() =>
      expect(reported.at(-1)).toEqual([
        {
          kind: 'set',
          path: 'experience.0.bullets',
          value: ['Designed NestJS microservices.', 'Hardened the API.'],
        },
      ]),
    );
    // Controlled: the DOM shows what was typed, not the writer's original.
    expect(
      (
        container.querySelectorAll(
          '.tpl-bullet textarea',
        )[1] as HTMLTextAreaElement
      ).value,
    ).toBe('Hardened the API.');
  });

  it('keeps a wrapping bullet able to wrap while it is edited', async () => {
    const long = 'A bullet long enough to wrap over more than a single line.';
    const data = resume({
      experience: [{ ...resume().experience[0], bullets: [long] }],
    });
    const { container } = renderEditor(data);
    await selectField(long, /Remove bullet/);
    await waitFor(() =>
      expect(container.querySelector('.tpl-bullet textarea')).toBeTruthy(),
    );

    // A textarea wraps; an <input type="text"> would have silently truncated
    // this to one scrolling line. The growing box mirrors the text exactly.
    const field = container.querySelector('.tpl-bullet textarea');
    expect(field).toBeTruthy();
    const mirror = container.querySelector('.tpl-bullet .tpl-grow');
    expect(mirror?.getAttribute('data-value')).toBe(long);
  });
});

describe('the overlay the editor produces', () => {
  it('is empty for a document nobody touched', () => {
    const data = resume();
    const { reported } = renderEditor(data);
    expect(reported.at(-1)).toEqual([]);
  });

  it('holds exactly the edited path after one change', async () => {
    const data = resume();
    const { reported } = renderEditor(data);

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    expect(reported.at(-1)).toEqual([
      {
        // The overlay's operations now carry an explicit discriminant; a
        // replacement is `set`.
        kind: 'set',
        path: 'experience.0.bullets',
        value: ['Designed NestJS microservices.'],
      },
    ]);
  });

  it('carries no component name, node id, or editor key', async () => {
    const data = resume();
    const { reported } = renderEditor(data);

    await selectField('Improved API security.', /experience\.0\.bullets/);
    click(await screen.findByLabelText('Remove bullet 2'));

    const json = JSON.stringify(reported.at(-1));
    expect(json).not.toMatch(
      /resolvedName|ROOT|linkedNodes|EditableBulletList/,
    );
  });
});

describe('reading the fields the save stores', () => {
  /*
   * These used to walk Craft's serialized node tree, looking for nodes that
   * carried a `path` prop. There is no tree — the registry is keyed by path —
   * so what is left is the NORMALISATION, and it is the part that always
   * mattered: it decides what a stored overlay contains.
   */
  const values = new Map<string, string | string[]>([
    ['summary', '  Trimmed.  '],
    ['experience.0.bullets', ['One.', '  ', '']],
  ]);

  it('trims text and drops blank list entries', () => {
    // A blank line is not content — it is a bullet the candidate emptied. And
    // an untrimmed field differs from the writer's wording by a space, which
    // would be stored as an edit the candidate never made.
    expect(valuesFromRegistry(values)).toEqual({
      summary: 'Trimmed.',
      'experience.0.bullets': ['One.'],
    });
  });

  it('stores nothing for a document nobody touched', () => {
    expect(editsFromFields(new Map(), resume())).toEqual([]);
  });

  it('produces the overlay it has always produced', () => {
    /*
     * THE invariant of `retire-craftjs`, as one assertion.
     *
     * The editing mechanism changed underneath this; the stored document must
     * not have. The overlay is what reaches Firestore, what a template switch
     * re-projects, and what every resume saved before this change is written
     * in — so a difference here is not a refactor, it is a migration nobody
     * planned.
     *
     * Pinned as a literal rather than derived, because a derived expectation
     * moves with the code it is checking. These exact bytes are what the node
     * walk produced.
     */
    const base = resume();
    const values = new Map<string, string | string[]>([
      /* Unchanged from the writer's resume: must NOT appear in the overlay. */
      ['name', base.name],
      /* Changed: must appear, trimmed. */
      ['summary', '  A shorter summary.  '],
      ['experience.0.title', 'Staff Engineer'],
      /* A list, with the blanks the candidate emptied dropped. */
      ['experience.0.bullets', ['Shipped it.', '   ', '']],
    ]);

    expect(editsFromFields(values, base)).toEqual([
      { kind: 'set', path: 'experience.0.bullets', value: ['Shipped it.'] },
      { kind: 'set', path: 'experience.0.title', value: 'Staff Engineer' },
      { kind: 'set', path: 'summary', value: 'A shorter summary.' },
    ]);
  });
});

describe('the document style', () => {
  it('reaches the page as custom properties on the template root', () => {
    const { container } = renderPresented(resume(), {
      style: { font: 'garamond', ink: 'navy', scale: 1.1 },
    });
    // One element carries the style: the template root. The stylesheet does the
    // rest, so no node had to be handed a typeface.
    const root = container.querySelector('.tpl-harvard') as HTMLElement;
    expect(root.style.getPropertyValue('--h-font')).toContain('Garamond');
    expect(root.style.getPropertyValue('--h-ink')).toBe(INK_COLORS.navy.hex);
    expect(root.style.getPropertyValue('--h-scale')).toBe('1.1');
  });

  it('renders the template’s own defaults when no style is stored', () => {
    const { container } = renderDocument(resume());
    const root = container.querySelector('.tpl-harvard') as HTMLElement;
    expect(root.style.getPropertyValue('--h-font')).toBe('');
    expect(root.style.getPropertyValue('--h-scale')).toBe('');
  });

  it('does not change page geometry', () => {
    // Scaling makes the type bigger; it must not make the page bigger.
    const { container } = renderPresented(resume(), {
      style: { font: 'arial', ink: 'ink', scale: 1.2 },
    });
    const root = container.querySelector('.tpl-harvard') as HTMLElement;
    expect(root.style.width).toBe('');
    expect(root.style.padding).toBe('');
  });
});

describe('per-field formatting', () => {
  const withFormat = (formats: ResumeFormats) =>
    renderPresented(resume(), { formats });

  it('applies emphasis and alignment to the whole field', () => {
    const { container } = withFormat([
      { path: 'summary', bold: true, align: 'center' },
    ]);
    const field = container.querySelector('[data-path="summary"]');
    expect(field?.className).toContain('is-bold');
    expect(field?.className).toContain('is-center');
  });

  it('applies an ink from the catalog, never a raw colour', () => {
    const { container } = withFormat([{ path: 'summary', ink: 'maroon' }]);
    const field = container.querySelector<HTMLElement>('[data-path="summary"]');
    expect(field?.style.getPropertyValue('--f-ink')).toBe(
      INK_COLORS.maroon.hex,
    );
    expect(field?.hasAttribute('data-ink')).toBe(true);
  });

  it('leaves every unformatted field alone', () => {
    const { container } = withFormat([{ path: 'summary', bold: true }]);
    const other = container.querySelector('[data-path="name"]');
    expect(other?.className).not.toContain('is-bold');
  });

  it('never puts formatting into the resume text', () => {
    // The contract the whole per-field decision rests on: formatted or not, the
    // document holds the same strings, so copy-out and ATS extraction are
    // unaffected. See design.md, decision 2.
    const plain = renderDocument(resume()).container.textContent;
    cleanup();
    const fancy = withFormat([
      { path: 'summary', bold: true, align: 'right', ink: 'forest' },
      { path: 'name', ink: 'navy' },
    ]).container.textContent;
    expect(fancy).toBe(plain);
  });
});

describe('pagination', () => {
  /**
   * jsdom has no layout engine, so every measurement is zero. That makes these
   * tests about the property that matters most for a paginator: it is
   * PRESENTATION. Unmeasured, it must still render the whole document and write
   * nothing — which is exactly the state jsdom reproduces for free.
   */
  it('renders every section even when nothing can be measured', () => {
    const { container } = renderEditor(resume());
    expect(screen.getByText('Professional Summary')).toBeTruthy();
    expect(screen.getByText('Experience')).toBeTruthy();
    expect(container.querySelectorAll('[data-block]').length).toBeGreaterThan(
      0,
    );
  });

  it('always draws at least one sheet, and the sheets carry no content', () => {
    const { container } = renderEditor(resume());
    const sheets = container.querySelectorAll('.tpl-sheet');
    expect(sheets.length).toBeGreaterThanOrEqual(1);
    // Only the page number: nothing that could be lost to a repagination.
    for (const sheet of sheets) {
      expect(sheet.textContent).toMatch(/^\d+ \/ \d+$/);
    }
    expect(
      container
        .querySelector('.tpl-pages__sheets')
        ?.getAttribute('aria-hidden'),
    ).toBe('true');
  });

  it('holds the paper open to a full page when the record is nearly empty', () => {
    /*
     * The sheets are absolutely positioned decoration and contribute no height,
     * so `.tpl-pages` used to collapse to the text — a record with only a name
     * rendered as a strip of paper cut off mid-page. It reserves every sheet the
     * paginator drew, which is the state every new career profile starts in.
     */
    const { container } = renderEditor(resume());
    const pages = container.querySelector('.tpl-pages') as HTMLElement;
    const drawn = container.querySelectorAll('.tpl-sheet').length;

    // The stylesheet reserves `--pages * (--page-h + --page-gap) - --page-gap`.
    // jsdom loads no CSS, so what is pinned here is the contract that rule
    // depends on: the count matches the sheets actually drawn, against the same
    // two custom properties the sheets are positioned with — so the paper and
    // the height reserved for it cannot disagree.
    expect(pages.style.getPropertyValue('--pages')).toBe(String(drawn));
    expect(pages.style.getPropertyValue('--page-h')).toBe(`${11 * 96}px`);
    expect(pages.style.getPropertyValue('--page-gap')).toBe('28px');
  });

  it('reports no unsaved change for paginating', () => {
    // Pagination writes margins onto elements; it must never look like an edit.
    const { reported } = renderEditor(resume());
    expect(reported.at(-1)).toEqual([]);
  });

  it('marks the blocks a paginator needs, including keep-with-next headings', () => {
    const { container } = renderEditor(resume());
    expect(
      container.querySelectorAll('[data-keep-with-next]').length,
    ).toBeGreaterThan(0);
    for (const heading of container.querySelectorAll('[data-keep-with-next]')) {
      expect(heading.hasAttribute('data-block')).toBe(true);
    }
  });
});

describe('live formatting', () => {
  /**
   * The bug this guards: `<Frame>` children are Craft.js's INITIAL node tree.
   * Node props are created from that JSX once and then live in Craft's store, so
   * passing `style`/`formats` down through `<Element>` left every formatting
   * change invisible until something forced a remount.
   */
  function editor(props: { style?: DocumentStyle; formats?: ResumeFormats }) {
    const data = resume();
    return (
      <TemplateEditor
        templateId={DEFAULT_TEMPLATE_ID}
        base={data}
        presented={data}
        onEditsChange={() => undefined}
        onSelectionChange={() => undefined}
        {...props}
      />
    );
  }

  it('shows a field’s formatting the moment it is applied', () => {
    const { container, rerender } = render(editor({ formats: [] }));
    expect(
      container.querySelector('[data-path="summary"]')?.className,
    ).not.toContain('is-bold');

    rerender(editor({ formats: [{ path: 'summary', bold: true }] }));
    expect(
      container.querySelector('[data-path="summary"]')?.className,
    ).toContain('is-bold');
  });

  it('shows a document style the moment it is chosen', () => {
    const { container, rerender } = render(
      editor({ style: { font: 'helvetica', ink: 'ink', scale: 1 } }),
    );
    rerender(editor({ style: { font: 'garamond', ink: 'navy', scale: 1.1 } }));

    const root = container.querySelector('.tpl-harvard') as HTMLElement;
    expect(root.style.getPropertyValue('--h-font')).toContain('Garamond');
    expect(root.style.getPropertyValue('--h-scale')).toBe('1.1');
  });

  it('removes formatting the moment it is cleared', () => {
    const { container, rerender } = render(
      editor({ formats: [{ path: 'summary', align: 'center' }] }),
    );
    expect(
      container.querySelector('[data-path="summary"]')?.className,
    ).toContain('is-center');

    rerender(editor({ formats: [] }));
    expect(
      container.querySelector('[data-path="summary"]')?.className,
    ).not.toContain('is-center');
  });
});

describe('an overlay is template-independent', () => {
  /**
   * The claim the architecture has been making since #29, testable at last now
   * that two real templates exist: an overlay addresses `ResumeObject` PATHS, so
   * an edit made under one template applies unchanged under another. Nothing
   * translates, migrates, or is lost.
   */
  const EDITS: ResumeEdits = [
    { kind: 'set', path: 'summary', value: 'Edited under one template.' },
    {
      kind: 'set',
      path: 'experience.0.bullets',
      value: ['The only bullet now.'],
    },
  ];

  function renderIn(templateId: 'harvard' | 'executive') {
    const base = resume();
    const { Document } = TEMPLATE_RENDERERS[templateId];
    return render(
      <DocumentPresentationProvider>
        <FieldRegistryProvider enabled>
          <Document resume={applyPresentation(base, EDITS)} />
        </FieldRegistryProvider>
      </DocumentPresentationProvider>,
    );
  }

  it('applies the same edits in both templates', () => {
    const harvard = renderIn('harvard');
    expect(harvard.container.textContent).toContain(
      'Edited under one template.',
    );
    expect(harvard.container.textContent).toContain('The only bullet now.');
    expect(harvard.container.textContent).not.toContain(
      'Improved API security.',
    );
    cleanup();

    const executive = renderIn('executive');
    expect(executive.container.textContent).toContain(
      'Edited under one template.',
    );
    expect(executive.container.textContent).toContain('The only bullet now.');
    expect(executive.container.textContent).not.toContain(
      'Improved API security.',
    );
  });

  it('addresses the same paths in both, so nothing needs translating', () => {
    const pathsIn = (view: ReturnType<typeof renderIn>) =>
      new Set(
        Array.from(view.container.querySelectorAll('[data-path]')).map((el) =>
          el.getAttribute('data-path'),
        ),
      );

    const harvard = pathsIn(renderIn('harvard'));
    cleanup();
    const executive = pathsIn(renderIn('executive'));

    // Not identical sets — the templates show different fields — but every path
    // an overlay could name is a domain path both understand.
    for (const shared of ['name', 'summary', 'experience.0.bullets']) {
      expect(harvard.has(shared), `harvard: ${shared}`).toBe(true);
      expect(executive.has(shared), `executive: ${shared}`).toBe(true);
    }
  });
});
