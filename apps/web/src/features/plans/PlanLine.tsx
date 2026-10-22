/**
 * One line of a plan's inclusions, with its leading quantity brought forward.
 *
 * Every plan lists nearly the same sentences — the difference between Free and
 * Pro is `3` against `150`, and in uniform muted prose those two characters
 * were the least visible thing on the card. The number IS the comparison, so it
 * is the number that gets the weight.
 *
 * Purely presentational, and deliberately so. The catalog strings stay plain
 * because `plans.spec.ts` asserts the advertised line equals the enforced cap
 * exactly (`${plan.limit} tailored resumes per month`) — that equality is what
 * stops the card and the meter drifting apart, and markup inside the string
 * would break it. Nothing here changes a word; it only decides what is bold.
 */
export function PlanLine({ text }: { text: string }) {
  /*
   * A leading run of digits only. Not "the first number anywhere in the line":
   * that would pick the `2` out of "ATS-safe" style copy and emphasise noise.
   */
  const match = /^(\d[\d,]*)\s+(.+)$/.exec(text);
  if (!match) return text;

  return (
    <>
      <strong className="font-semibold text-(--color-text)">{match[1]}</strong>{' '}
      {match[2]}
    </>
  );
}
