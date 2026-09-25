import { Fragment, type ReactNode } from 'react';

const MARK = '\u0000';

/**
 * A translated sentence with elements inside it — a bold phrase, a link.
 *
 * The sentence stays ONE message with named slots, because word order is the
 * translator's: "Usaremos {profile}: todo lo que…" puts the phrase where
 * Spanish wants it. Splitting it into fragments around the element would fix
 * English word order into every language.
 *
 *   rich(m.intake_from_profile, { profile: <strong>{m.your_profile()}</strong> })
 */
export function rich<K extends string>(
  message: (slots: Record<K, string>) => string,
  nodes: Record<K, ReactNode>,
): ReactNode {
  const slots = Object.fromEntries(
    Object.keys(nodes).map((name) => [name, `${MARK}${name}${MARK}`]),
  ) as Record<K, string>;
  const parts = message(slots).split(MARK);
  return parts.map((part, i) =>
    i % 2 === 1 ? <Fragment key={i}>{nodes[part as K]}</Fragment> : part,
  );
}
