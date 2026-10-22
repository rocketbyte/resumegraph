import {
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import {
  TEMPLATES,
  resolveTemplates,
  type TemplateId,
} from '@resumegraph/core';
import { TemplateRail } from './TemplateRail.js';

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

/*
 * Every card is a button and so is every badge, so `getAllByRole('button')` is
 * no longer "the cards" and `{ name: /Executive/ }` matches two elements. These
 * scope to the card, which is what these assertions were always about.
 */
const cards = (): HTMLElement[] =>
  screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-pressed'));

const card = async (name: string): Promise<HTMLElement> => {
  await waitFor(() => expect(cards().length).toBe(OFFERED.length));
  return cards().find((b) => b.textContent?.includes(name)) as HTMLElement;
};

describe('the chooser', () => {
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

describe('the rail survives an API that is not the same age as the bundle', () => {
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
  it('lists that template’s guarantees in full when the badge is operated', async () => {
    renderRail({ selected: 'executive' });
    await card('Executive');

    fireEvent.click(
      screen.getByRole('button', { name: /Executive: 1 column/ }),
    );

    const popover = await screen.findByRole('dialog');
    const listed = within(popover)
      .getAllByRole('listitem')
      .map((li) => li.textContent);
    expect(listed).toEqual([...TEMPLATES.executive.ats]);
  });
});
