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
 * product rather than anybody's resume.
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

/*
 * Every card is a button and so is every badge, so `getAllByRole('button')` is
 * no longer "the cards" and `{ name: /Executive/ }` matches two elements. These
 * scope to the card, which is what these assertions were always about.
 */
const cards = (): HTMLElement[] =>
  screen.getAllByRole('button').filter((b) => b.classList.contains('tcard'));

const card = async (name: string): Promise<HTMLElement> => {
  await waitFor(() => expect(cards().length).toBe(OFFERED.length));
  return cards().find((b) => b.textContent?.includes(name)) as HTMLElement;
};

describe('the chooser', () => {
  it('shows one card per offered template, in the served order', async () => {
    renderRail();
    await waitFor(() => expect(cards()).toHaveLength(OFFERED.length));
    expect(cards().map((b) => b.textContent)).toEqual(
      OFFERED.map((t) => t.name),
    );
  });

  it('marks the selected template', async () => {
    renderRail({ selected: 'executive' });
    expect((await card('Executive')).getAttribute('aria-pressed')).toBe('true');
    expect((await card('Harvard')).getAttribute('aria-pressed')).toBe('false');
  });

  it('reports the template whose card was chosen', async () => {
    const chosen: TemplateId[] = [];
    renderRail({ onSelect: (id) => chosen.push(id) });
    fireEvent.click(await card('Executive'));
    expect(chosen).toEqual(['executive']);
  });

  it('falls back to the catalog when the request fails', async () => {
    // The editor has to open either way; an empty chooser is not a fallback.
    renderRail({ templates: () => Promise.reject(new Error('offline')) });
    expect(await card('Harvard')).toBeTruthy();
  });
});

describe('each card depicts its own template', () => {
  it('draws a different miniature per template', async () => {
    // The defect this change exists for: both cards drew one generic picture
    // traced from Harvard, so the control for telling templates apart asserted
    // a sameness that is false.
    const { container } = renderRail();
    await card('Executive');

    const drawn = previews(container).map((p) => p.innerHTML);
    expect(drawn).toHaveLength(OFFERED.length);
    expect(new Set(drawn).size).toBe(OFFERED.length);
  });

  it('gives Executive the band and the columns that make it not Harvard', async () => {
    renderRail();
    await card('Executive');

    /* By NAME, not by position: the catalog's order is the catalog's to
       change, and this assertion is about two particular miniatures. */
    const previewOf = (name: string) =>
      (
        cards().find((b) => b.textContent?.includes(name)) as HTMLElement
      ).querySelector('.tcard__preview') as HTMLElement;
    const harvard = previewOf('Harvard');
    const executive = previewOf('Executive');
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
    await card('Executive');
    for (const preview of previews(container)) {
      expect(preview.querySelector('[aria-hidden="true"]')).toBeTruthy();
      expect(preview.textContent).toBe('');
    }
  });
});

describe('what the rail says about the selected template', () => {
  it('describes the selected one', async () => {
    renderRail({ selected: 'executive' });
    await card('Executive');
    expect(
      screen.getByText(
        new RegExp(TEMPLATES.executive.description.slice(0, 30)),
      ),
    ).toBeTruthy();
  });

  it('states the page size once, with the description and not on any card', async () => {
    const { container } = renderRail();
    await card('Executive');

    // Every catalog template is US Letter, so a card repeating it spends a
    // line of text distinguishing nothing.
    for (const c of cards()) {
      expect(c.textContent).not.toMatch(/Letter|A4/);
    }
    // It sits in the selected template's info panel now, beside its name.
    expect(container.querySelector('.tinfo')?.textContent).toMatch(/US Letter/);
  });
});

describe('the rail survives an API that is not the same age as the bundle', () => {
  it('never prints an undefined column count', async () => {
    /*
     * The defect this guards, which shipped: `columns` was read off the served
     * list, the running API predated the field, and every card read
     * "undefined columns". An API one deploy behind the web app is a normal
     * state — the badge is a renderer-bound fact and the renderer is in THIS
     * bundle, so it is resolved locally.
     */
    const stale = resolveTemplates().map(({ columns: _drop, ...rest }) => rest);
    renderRail({ templates: async () => stale as typeof OFFERED });
    await card('Harvard');

    for (const badge of document.querySelectorAll('.tcard__cols')) {
      expect(badge.textContent).not.toMatch(/undefined|NaN/);
    }
    expect(
      screen.getByRole('button', { name: /Harvard: 1 column/ }),
    ).toBeTruthy();
  });

  it('drops a served template it has no renderer for, rather than throwing', async () => {
    // The mirror case, and the worse one: `<Thumb />` on `undefined` throws and
    // takes out the whole rail, so a web bundle one deploy behind an API is a
    // blank editor rather than a missing card.
    const ahead = [
      ...resolveTemplates(),
      { ...resolveTemplates()[0], id: 'from-the-future', name: 'Future' },
    ];
    renderRail({ templates: async () => ahead as typeof OFFERED });
    await card('Harvard');

    expect(cards().map((c) => c.textContent)).not.toContain('Future');
    expect(cards()).toHaveLength(OFFERED.length);
  });
});

describe('the badge, and the guarantees behind it', () => {
  it('states each template’s column structure, from the catalog', async () => {
    /*
     * From `columns`, never from the guarantee text. The number exists so a
     * badge is not produced by matching a regex against a sentence written for
     * a candidate — which would go silently wrong the first time somebody
     * reworded it, in the one property a screener reads differently.
     */
    renderRail();
    await card('Executive');

    for (const id of ['harvard', 'executive', 'meridian', 'cobalt'] as const) {
      const t = TEMPLATES[id];
      const label = t.columns === 1 ? '1 column' : `${t.columns} columns`;
      expect(
        screen.getByRole('button', { name: new RegExp(`${t.name}: ${label}`) }),
        id,
      ).toBeTruthy();
    }
  });

  it('keeps the guarantees out of the rail until they are asked for', async () => {
    const { container } = renderRail();
    await card('Executive');

    // The `<details>` panel is gone: it was the rail's longest block and was
    // read once per account.
    expect(container.querySelector('details')).toBeNull();
    expect(screen.queryByText('ATS-safe by construction')).toBeNull();
    expect(container.querySelectorAll('.rail__ats li')).toHaveLength(0);
  });

  it('lists that template’s guarantees in full when the badge is operated', async () => {
    renderRail({ selected: 'executive' });
    await card('Executive');

    fireEvent.click(
      screen.getByRole('button', { name: /Executive: 1 column/ }),
    );

    const popover = await screen.findByRole('dialog');
    const listed = Array.from(popover.querySelectorAll('.rail__ats li')).map(
      (li) => li.textContent,
    );
    expect(listed).toEqual([...TEMPLATES.executive.ats]);
  });

  it('opens the guarantees of the badge that was pressed, not the selected one', async () => {
    // Each card carries its own, so a candidate can compare before choosing.
    renderRail({ selected: 'harvard' });
    await card('Cobalt');

    fireEvent.click(screen.getByRole('button', { name: /Cobalt: 2 columns/ }));

    const popover = await screen.findByRole('dialog');
    const listed = Array.from(popover.querySelectorAll('.rail__ats li')).map(
      (li) => li.textContent,
    );
    expect(listed).toEqual([...TEMPLATES.cobalt.ats]);
  });

  it('closes on Escape and gives focus back to the badge', async () => {
    renderRail();
    await card('Harvard');
    const badge = screen.getByRole('button', { name: /Harvard: 1 column/ });

    fireEvent.click(badge);
    expect(badge.getAttribute('aria-expanded')).toBe('true');

    fireEvent.keyDown(await screen.findByRole('dialog'), { key: 'Escape' });
    await waitFor(() =>
      expect(badge.getAttribute('aria-expanded')).toBe('false'),
    );
    // Otherwise focus is left on a node that no longer exists and the next Tab
    // restarts from the top of the page.
    await waitFor(() => expect(document.activeElement).toBe(badge));
  });
});
