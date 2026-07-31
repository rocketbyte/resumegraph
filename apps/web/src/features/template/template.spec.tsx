import {
  act,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import { Editor, Element, Frame } from '@craftjs/core';
import { DEFAULT_TEMPLATE_ID, type ResumeObject } from '@cvgs/core';
import { TEMPLATE_RENDERERS } from './registry.js';
import { TemplateEditor } from './TemplateEditor.js';
import { editsFromSerialized, valuesFromSerialized } from './serialize.js';

/**
 * The Harvard document and the editing affordances over it.
 *
 * Everything here is asserted through the rendered document rather than through
 * Craft.js internals: what matters is that the page is right and that clicking
 * into it does not move anything.
 */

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
async function selectField(text: string | RegExp, reveals: RegExp) {
  await waitFor(() => {
    fireEvent.mouseDown(screen.getByText(text));
    // `getAllBy`: a selected list reveals several controls, and `getBy` would
    // throw on the multiple match rather than report the field as selected.
    expect(screen.getAllByLabelText(reveals).length).toBeGreaterThan(0);
  });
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

/** The document alone, with no editor chrome — for structural assertions. */
function renderDocument(data: ResumeObject) {
  const { Document, resolver } = TEMPLATE_RENDERERS[DEFAULT_TEMPLATE_ID];
  return render(
    <Editor resolver={resolver}>
      <Frame>
        <Element is={Document} resume={data} />
      </Frame>
    </Editor>,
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

  it('renders a skill group inline, with no rating and no years', () => {
    const { container } = renderDocument(resume());
    const group = container.querySelector('.tpl-harvard__skill-group');
    expect(group?.textContent).toContain('Backend');
    expect(group?.textContent).toContain('Node.js, TypeScript');
    expect(container.querySelector('meter')).toBeNull();
    expect(container.querySelector('progress')).toBeNull();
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
    />,
  );
  return { ...view, reported };
}

describe('editing a bullet list', () => {
  it('shows plain text until the list is selected', async () => {
    const { container } = renderEditor(resume());

    expect(container.querySelectorAll('textarea')).toHaveLength(0);

    await selectField('Designed NestJS microservices.', /bullet/);
    await waitFor(() =>
      expect(container.querySelectorAll('textarea').length).toBeGreaterThan(0),
    );
  });

  it('adds a bullet after the one whose control was used', async () => {
    const { container } = renderEditor(resume());
    await selectField('Designed NestJS microservices.', /bullet/);

    click(await screen.findByLabelText('Add a bullet after 1'));
    expect(container.querySelectorAll('.tpl-bullet')).toHaveLength(3);
  });

  it('removes the bullet whose control was used', async () => {
    const { container } = renderEditor(resume());
    await selectField('Improved API security.', /bullet/);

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
    await selectField('The only bullet.', /Remove bullet/);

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
    await selectField('Improved API security.', /bullet/);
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

    await selectField('Improved API security.', /bullet/);
    click(await screen.findByLabelText('Remove bullet 2'));

    expect(reported.at(-1)).toEqual([
      {
        path: 'experience.0.bullets',
        value: ['Designed NestJS microservices.'],
      },
    ]);
  });

  it('carries no component name, node id, or editor key', async () => {
    const data = resume();
    const { reported } = renderEditor(data);

    await selectField('Improved API security.', /bullet/);
    click(await screen.findByLabelText('Remove bullet 2'));

    const json = JSON.stringify(reported.at(-1));
    expect(json).not.toMatch(
      /resolvedName|ROOT|linkedNodes|EditableBulletList/,
    );
  });
});

describe('reading a serialized tree', () => {
  const tree = JSON.stringify({
    ROOT: { props: { resume: { name: 'ignored — no path prop' } } },
    a: { props: { path: 'summary', value: '  Trimmed.  ' } },
    b: { props: { path: 'experience.0.bullets', items: ['One.', '  ', ''] } },
    c: { props: { nothing: 'to see' } },
  });

  it('reads only the nodes that carry a domain path', () => {
    expect(Object.keys(valuesFromSerialized(tree)).sort()).toEqual([
      'experience.0.bullets',
      'summary',
    ]);
  });

  it('trims text and drops blank list entries', () => {
    // A blank line is not content — it is a bullet the candidate emptied.
    expect(valuesFromSerialized(tree)).toEqual({
      summary: 'Trimmed.',
      'experience.0.bullets': ['One.'],
    });
  });

  it('survives a tree it cannot parse', () => {
    expect(valuesFromSerialized('not json')).toEqual({});
    expect(editsFromSerialized('not json', resume())).toEqual([]);
  });
});
