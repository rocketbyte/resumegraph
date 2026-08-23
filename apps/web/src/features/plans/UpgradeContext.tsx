import { planDetails, type UsageView } from '@cvgs/core';

export interface UpgradeContextProps {
  usage: UsageView | null;
}

/**
 * Where the reader actually stands, said before anything is sold to them.
 *
 * The strongest pricing pages put the buyer's own situation at the top —
 * "you've used everything you have" is more persuasive than any adjective,
 * because it is about them and it is checkable.
 *
 * The honest version of that is narrow: it reports what the account has, and
 * it reports the good news as readily as the bad. Somebody with plenty left is
 * told so, and is not nudged. A page that only ever says "you're running out"
 * is a page that has decided the answer before reading the number.
 *
 * Renders NOTHING until usage is known. A guess here would be a claim about the
 * reader that happens to be wrong, which is worse than silence.
 */
export function UpgradeContext({ usage }: UpgradeContextProps) {
  if (!usage) return null;

  const { remaining, limit, credits, plan } = usage;
  const name = planDetails(plan).name;

  /*
   * Out. The most useful thing to say is when it comes back, so the reader can
   * decide to wait — which is a real option and one a seller is tempted to
   * leave out.
   */
  if (remaining <= 0) {
    return (
      <p className="upgrade__context" role="status">
        <strong>
          You’ve used all {limit} of your tailored resumes this month.
        </strong>{' '}
        {credits > 0
          ? `You still have ${credits} bought resume${credits === 1 ? '' : 's'} to use.`
          : 'Your allowance returns at the start of next month — or you can carry on now.'}
      </p>
    );
  }

  /* Close to it. Stated as a fact, without an adjective doing the pushing. */
  if (limit > 0 && remaining <= Math.max(1, Math.floor(limit * 0.25))) {
    return (
      <p className="upgrade__context" role="status">
        <strong>
          {remaining} of your {limit} tailored resumes{' '}
          {remaining === 1 ? 'is' : 'are'} left this month.
        </strong>{' '}
        They refresh at the start of next month.
      </p>
    );
  }

  /*
   * Plenty left. Said plainly, and NOT dressed up as a reason to buy: somebody
   * who is comfortably inside their allowance is here to look, and telling them
   * they are fine is what makes the other two messages worth believing.
   */
  return (
    <p className="upgrade__context" role="status">
      You’re on <strong>{name}</strong>, with {remaining} of {limit} tailored
      resumes left this month.
    </p>
  );
}
