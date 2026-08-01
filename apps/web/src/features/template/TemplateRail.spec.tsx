import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { TEMPLATES, resolveTemplates, type TemplateId } from '@cvgs/core';
import { TemplateRail } from './TemplateRail.js';
import { TEMPLATE_THUMBS } from './thumbnails.js';

/**
 * The template chooser, on its own.
 *
 * It previously had no suite of its own — it was only ever exercised through the
 * whole editor route, which needs a run, an account, a Craft.js `<Editor>` and a
 * document. That is why two templates shipped sharing one generic miniature: the
 * cheapest test that would have caught it was expensive to write.
 *
 * Nothing here needs a fixture beyond the catalog, because the rail renders the
 * product rather than anybody's résumé.
 */

const OFFERED = resolveTemplates();

function renderRail(
  options: {
    selected?: TemplateId;
    onSelect?: (id: TemplateId) => void;
    templates?: () => Promise<typeof OFFERED>;
  } = {},
) {
  const client = {
    listTemplates: options.templates ?? (async () => OFFERED),
  };
  return render(
    <TemplateRail
      selected={options.selected ?? 'harvard'}
      onSelect={options.onSelect ?? (() => undefined)}
      client={client}
    />,
  );
}

const previews = (container: HTMLElement) =>
  Array.from(container.querySelectorAll('.tcard__preview'));

describe('the chooser', () => {
  it('shows one card per offered template, in the served order', async () => {
    renderRail();
    await waitFor(() =>
      expect(screen.getAllByRole('button')).toHaveLength(OFFERED.length),
    );
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(
      OFFERED.map((t) => t.name),
    );
  });

  it('marks the selected template', async () => {
    renderRail({ selected: 'executive' });
    const card = await screen.findByRole('button', { name: /Executive/ });
    expect(card.getAttribute('aria-pressed')).toBe('true');
    expect(
      screen
        .getByRole('button', { name: /Harvard/ })
        .getAttribute('aria-pressed'),
    ).toBe('false');
  });

  it('reports the template whose card was chosen', async () => {
    const chosen: TemplateId[] = [];
    renderRail({ onSelect: (id) => chosen.push(id) });
    fireEvent.click(await screen.findByRole('button', { name: /Executive/ }));
    expect(chosen).toEqual(['executive']);
  });

  it('falls back to the catalog when the request fails', async () => {
    // The editor has to open either way; an empty chooser is not a fallback.
    renderRail({ templates: () => Promise.reject(new Error('offline')) });
    expect(await screen.findByRole('button', { name: /Harvard/ })).toBeTruthy();
  });
});

describe('each card depicts its own template', () => {
  it('draws a different miniature per template', async () => {
    // The defect this change exists for: both cards drew one generic picture
    // traced from Harvard, so the control for telling templates apart asserted
    // a sameness that is false.
    const { container } = renderRail();
    await screen.findByRole('button', { name: /Executive/ });

    const drawn = previews(container).map((p) => p.innerHTML);
    expect(drawn).toHaveLength(OFFERED.length);
    expect(new Set(drawn).size).toBe(OFFERED.length);
  });

  it('gives Executive the band and the columns that make it not Harvard', async () => {
    const { container } = renderRail();
    await screen.findByRole('button', { name: /Executive/ });

    const [harvard, executive] = previews(container);
    expect(executive.querySelector('.thumb__band')).toBeTruthy();
    expect(executive.querySelector('.thumb__cols')).toBeTruthy();
    expect(harvard.querySelector('.thumb__band')).toBeNull();
    expect(harvard.querySelector('.thumb__cols')).toBeNull();
  });

  it('has a miniature for every template the catalog offers', () => {
    expect(Object.keys(TEMPLATE_THUMBS).sort()).toEqual(
      Object.keys(TEMPLATES).sort(),
    );
  });

  it('adds nothing for a screen reader — the card is named by its template', async () => {
    const { container } = renderRail();
    await screen.findByRole('button', { name: /Executive/ });
    for (const preview of previews(container)) {
      expect(preview.querySelector('[aria-hidden="true"]')).toBeTruthy();
      expect(preview.textContent).toBe('');
    }
  });
});

describe('what the rail says about the selected template', () => {
  it('describes the selected one', async () => {
    renderRail({ selected: 'executive' });
    await screen.findByRole('button', { name: /Executive/ });
    expect(
      screen.getByText(
        new RegExp(TEMPLATES.executive.description.slice(0, 30)),
      ),
    ).toBeTruthy();
  });

  it('states the page size once, with the description and not on any card', async () => {
    const { container } = renderRail();
    await screen.findByRole('button', { name: /Executive/ });

    // Both catalog templates are US Letter, so a card repeating it spends a
    // line of text distinguishing nothing.
    for (const card of screen.getAllByRole('button')) {
      expect(card.textContent).not.toMatch(/Letter|A4/);
    }
    expect(container.querySelector('.rail__desc')?.textContent).toMatch(
      /US Letter/,
    );
  });
});

describe('the ATS guarantees', () => {
  it('are closed until they are asked for', async () => {
    const { container } = renderRail();
    await screen.findByRole('button', { name: /Executive/ });

    const panel = container.querySelector('details') as HTMLDetailsElement;
    expect(panel.open).toBe(false);
    expect(screen.getByText('ATS-safe by construction')).toBeTruthy();
  });

  it('list the selected template’s guarantees in full when opened', async () => {
    const { container } = renderRail({ selected: 'executive' });
    await screen.findByRole('button', { name: /Executive/ });

    const panel = container.querySelector('details') as HTMLDetailsElement;
    panel.open = true;

    const listed = Array.from(container.querySelectorAll('.rail__ats li')).map(
      (li) => li.textContent,
    );
    expect(listed).toEqual([...TEMPLATES.executive.ats]);
  });

  it('come last, after the chooser and the description', async () => {
    const { container } = renderRail();
    await screen.findByRole('button', { name: /Executive/ });

    const order = Array.from(
      container.querySelectorAll('.rail__grid, .rail__desc, .rail__ats-panel'),
    ).map((el) => el.className.split(' ')[0]);
    expect(order).toEqual(['rail__grid', 'rail__desc', 'rail__ats-panel']);
  });
});
