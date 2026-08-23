import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import {
  CREDITS,
  offeredPlans,
  PLANS,
  planTerms,
  planUpgradeFrom,
  type UsageView,
} from '@cvgs/core';
import { Upgrade } from './Upgrade';
import {
  AUDIENCE,
  PRICING_FAQ,
  PROMISES,
} from '../features/plans/upgradeCopy.js';

const offered = offeredPlans();
const paid = offered.find(({ id }) => planTerms(id))!;

function renderUpgrade(
  usage: Partial<UsageView> | null = null,
  at = '/upgrade',
) {
  const onStart = vi.fn();
  const onBack = vi.fn();
  render(
    <MemoryRouter initialEntries={[at]}>
      <Upgrade
        usage={usage as UsageView | null}
        onStart={onStart}
        onBack={onBack}
      />
    </MemoryRouter>,
  );
  return { onStart, onBack };
}

describe('Upgrade — the way out is never hidden', () => {
  /*
   * This page is rendered without the app's rail, so the back control is the
   * ONLY way off it. That makes its presence a correctness property, not a
   * decoration.
   */
  it('offers a back control', () => {
    renderUpgrade();
    expect(screen.getByRole('button', { name: /back/i })).toBeTruthy();
  });

  it('leaves when it is pressed', () => {
    const { onBack } = renderUpgrade();
    fireEvent.click(screen.getByRole('button', { name: /back/i }));
    expect(onBack).toHaveBeenCalled();
  });
});

describe('Upgrade — every option is presented', () => {
  it('shows each sellable plan and the pay-per-resume option', () => {
    renderUpgrade();
    for (const { details } of offered) {
      expect(screen.getByRole('heading', { name: details.name })).toBeTruthy();
    }
    expect(screen.getByRole('heading', { name: CREDITS.name })).toBeTruthy();
  });

  /* "Which of these is me?" is the question a shopper actually arrives with. */
  it('says who each option is for', () => {
    renderUpgrade();
    for (const line of Object.values(AUDIENCE)) {
      expect(screen.getByText(line)).toBeTruthy();
    }
  });

  it('routes a chosen plan to checkout, naming no amount', () => {
    const { onStart } = renderUpgrade();
    fireEvent.click(
      screen.getByRole('button', {
        name: new RegExp(`^Subscribe to ${paid.details.name}`, 'i'),
      }),
    );
    expect(onStart).toHaveBeenCalledWith(
      expect.objectContaining({ kind: 'subscription', plan: paid.id }),
    );
  });

  it('marks the plan already held rather than offering to sell it again', () => {
    renderUpgrade({ plan: paid.id });
    expect(
      screen.getAllByText('This is your current plan.').length,
    ).toBeGreaterThan(0);
  });
});

describe('Upgrade — the selling is honest', () => {
  /**
   * Everything a reader can see, as one string.
   *
   * The rules below are asserted against the RENDERED page rather than against
   * the copy module, so a claim smuggled in through markup is caught too.
   */
  function visibleText(): string {
    renderUpgrade();
    return document.body.textContent ?? '';
  }

  /*
   * We have no customer count, no rating and no testimonial we could source.
   * Inventing one is the fastest way to make every other claim on the page —
   * including the true ones about what the rewrite will not do — suspect.
   */
  it('claims no social proof it cannot substantiate', () => {
    const text = visibleText().toLowerCase();
    for (const claim of [
      'customers',
      'users trust',
      'rated',
      'reviews',
      'testimonial',
      'join thousands',
      'loved by',
    ]) {
      expect(text).not.toContain(claim);
    }
  });

  /* The price is the same tomorrow. A deadline on it would be a lie. */
  it('manufactures no urgency', () => {
    const text = visibleText().toLowerCase();
    for (const push of [
      'limited time',
      'offer ends',
      'hurry',
      'act now',
      'only today',
      'spots left',
      'seats left',
      'expires soon',
    ]) {
      expect(text).not.toContain(push);
    }
  });

  /*
   * A reader deciding whether to spend money is reading for facts. Words that
   * describe nothing cost trust and buy no clarity.
   */
  it('uses plain words rather than buzzwords', () => {
    const text = visibleText().toLowerCase();
    for (const word of [
      'supercharge',
      'unlock',
      'seamless',
      'cutting-edge',
      'revolutionary',
      'game-changing',
      'best-in-class',
      'effortless',
      'leverage',
      '10x',
    ]) {
      expect(text).not.toContain(word);
    }
  });

  /*
   * The same rule the catalog is held to, and the same shape: no unlimited
   * claim about a CAPPED thing. Editing is genuinely uncapped — re-presenting a
   * finished run is deliberately unmetered — so saying so is a fact, not a
   * boast. What must never appear is "unlimited" next to an allowance the meter
   * enforces.
   */
  it('claims nothing unlimited that is capped', () => {
    renderUpgrade();
    /*
     * Per ELEMENT, not over the page's concatenated text: a list renders its
     * items with no punctuation between them, so splitting the body into
     * sentences glues "Unlimited edits" onto the allowance line beside it and
     * reports a claim neither line makes.
     */
    const claims = Array.from(document.querySelectorAll('li, p')).filter(
      (el) =>
        /unlimited/i.test(el.textContent ?? '') &&
        !Array.from(el.children).some((c) =>
          /unlimited/i.test(c.textContent ?? ''),
        ),
    );
    for (const el of claims) {
      expect(el.textContent).not.toMatch(
        /tailored resume|cover letter|global resume|per month|each month|a month/i,
      );
    }
  });

  /*
   * The two facts most likely to be quietly dropped in a rewrite, and the two a
   * buyer is most entitled to before paying.
   */
  it('states that cancelling keeps the period already paid for', () => {
    const text = visibleText().toLowerCase();
    expect(text).toContain('cancel');
    expect(text).toMatch(/already paid|paid for ends|until the end/);
  });

  it('states that card details do not reach us', () => {
    expect(visibleText().toLowerCase()).toMatch(
      /never see your card|never reach us/,
    );
  });
});

describe('Upgrade — the awkward questions are answered', () => {
  it('answers what happens when the allowance runs out, and how to leave', () => {
    renderUpgrade();
    for (const { q } of PRICING_FAQ) {
      expect(screen.getByText(q)).toBeTruthy();
    }
  });

  /*
   * Native `<details>`, so the answers are reachable with no script and found
   * by the browser's own in-page search — which is how somebody hunting for the
   * cancellation answer will actually hunt for it.
   */
  it('renders them as native disclosures', () => {
    renderUpgrade();
    expect(document.querySelectorAll('details').length).toBe(
      PRICING_FAQ.length,
    );
  });

  it('shows the reassurances beside the prices', () => {
    renderUpgrade();
    for (const { title } of PROMISES) {
      expect(screen.getByRole('heading', { name: title })).toBeTruthy();
    }
  });
});

describe('Upgrade — the address selects and never buys', () => {
  it('opens with the term the address names', () => {
    renderUpgrade(null, '/upgrade?plan=pro&term=annual');
    const annual = screen
      .getAllByRole('tab')
      .find((t) => /annual/i.test(t.textContent ?? ''));
    expect(annual?.getAttribute('aria-selected')).toBe('true');
  });

  it('starts no checkout merely by being opened', () => {
    const { onStart } = renderUpgrade(null, '/upgrade?plan=pro&term=annual');
    expect(onStart).not.toHaveBeenCalled();
  });

  /* A parameter naming a price must change nothing that is charged. */
  it('ignores an amount named in the address', () => {
    renderUpgrade(null, '/upgrade?plan=pro&term=annual&price=1&amount=1');
    for (const { id } of offered) {
      for (const line of PLANS[id].includes) {
        expect(document.body.textContent).toContain(
          line.replace(/^\d[\d,]*\s+/, ''),
        );
      }
    }
  });
});

describe('Upgrade — a card lists only what it adds', () => {
  const delta = planUpgradeFrom(paid.id)!;

  /*
   * Four of Pro's seven lines are word-for-word Free's. Printing both lists in
   * full made the reader diff two near-identical columns to find the three that
   * differ, which is work most will decline to do.
   */
  it('names the cheaper plan instead of repeating it', () => {
    renderUpgrade();
    expect(
      screen.getByText(`Everything in ${delta.from.name}, plus:`),
    ).toBeTruthy();
  });

  it('lists the difference and not the shared lines', () => {
    renderUpgrade();
    const card = screen
      .getByRole('heading', { name: paid.details.name })
      .closest('article')!;
    const shown = Array.from(card.querySelectorAll('.plan__includes li')).map(
      (li) => li.textContent?.replace(/\s+/g, ' ').trim(),
    );

    for (const add of delta.adds) {
      expect(shown).toContain(add);
    }
    /* Anything both plans carry is stated once, by the line above the list. */
    const shared = PLANS[paid.id].includes.filter(
      (l) => !delta.adds.includes(l),
    );
    for (const line of shared) {
      expect(shown).not.toContain(line);
    }
  });

  /* The cheapest plan on sale adds nothing to anything: it lists in full. */
  it('shows the cheapest plan in full', () => {
    const cheapest = offered[0];
    renderUpgrade();
    const card = screen
      .getByRole('heading', { name: cheapest.details.name })
      .closest('article')!;
    expect(card.textContent).not.toContain('Everything in');
    expect(card.querySelectorAll('.plan__includes li').length).toBe(
      cheapest.details.includes.length,
    );
  });
});

describe('Upgrade — the reader is told where they stand', () => {
  it('says nothing at all until usage is known', () => {
    renderUpgrade(null);
    expect(screen.queryByText(/left this month/i)).toBeNull();
    expect(screen.queryByText(/you.ve used all/i)).toBeNull();
  });

  it('says plainly when the allowance is gone', () => {
    renderUpgrade({
      plan: 'free',
      limit: 3,
      used: 3,
      remaining: 0,
      credits: 0,
    });
    expect(screen.getByText(/used all 3/i)).toBeTruthy();
    /* And that waiting is an option, which a seller is tempted to leave out. */
    expect(document.body.textContent).toMatch(
      /returns at the start of next month/i,
    );
  });

  it('points at bought resumes before selling more', () => {
    renderUpgrade({
      plan: 'free',
      limit: 3,
      used: 3,
      remaining: 0,
      credits: 7,
    });
    expect(document.body.textContent).toMatch(/7 bought resumes/i);
  });

  /*
   * The half that keeps the other half honest: somebody comfortably inside
   * their allowance is told so, not nudged.
   */
  it('tells a reader with plenty left that they have plenty left', () => {
    renderUpgrade({
      plan: 'pro',
      limit: 150,
      used: 2,
      remaining: 148,
      credits: 0,
    });
    expect(document.body.textContent).toMatch(/148 of 150/);
    expect(document.body.textContent).not.toMatch(
      /running out|hurry|last chance/i,
    );
  });
});

describe('Upgrade — paying is answered before it is asked', () => {
  it('names the card networks and where the details go', () => {
    renderUpgrade();
    const text = document.body.textContent ?? '';
    expect(text).toContain('Visa');
    expect(text).toContain('Mastercard');
    expect(text).toMatch(/never reach us/i);
  });
});
