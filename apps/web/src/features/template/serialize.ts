import {
  presentationEdits,
  type EditValue,
  type ResumeEdits,
  type ResumeObject,
} from '@resumegraph/core';

/**
 * The one place Craft.js's serialized format is read.
 *
 * Everything downstream — the client, the API, Firestore — receives a domain
 * overlay of `ResumeObject` field paths and never learns that an editor library
 * exists. That is what keeps a stored document independent of a React component
 * name, a resolver key, and a Craft.js major version. See `design.md`,
 * decision 1.
 */

/** A blank line is not content — it is a bullet the candidate emptied. */
function cleanList(items: readonly unknown[]): string[] {
  return items
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/**
 * The same read, from the field registry (`retire-craftjs`, #69).
 *
 * The registry is keyed by resume path, so there is no tree to walk and no node
 * to look inside: `collect` existed to find the nodes that carried a `path` and
 * pull `value` or `items` off them, and the map already IS that answer.
 *
 * What survives is the NORMALISATION, and it has to: a blank line is not
 * content — it is a bullet the candidate emptied — and an untrimmed field would
 * differ from the writer's wording by a space and be stored as an edit. Those
 * two rules decided what a stored overlay contains long before the editing
 * mechanism changed, and they outlive it.
 */
export function valuesFromRegistry(
  values: ReadonlyMap<string, EditValue>,
): Record<string, EditValue> {
  const out: Record<string, EditValue> = {};
  for (const [path, value] of values) {
    if (Array.isArray(value)) out[path] = cleanList(value);
    else if (typeof value === 'string') out[path] = value.trim();
  }
  return out;
}

/** The save path, from the field registry. */
export function editsFromFields(
  values: ReadonlyMap<string, EditValue>,
  base: ResumeObject,
  /* Carried through: structural operations are not derivable from a field. */
  structural: ResumeEdits = [],
  /* What a field holds because the template supplied it — see the registry. */
  defaults: ReadonlyMap<string, string> = new Map(),
): ResumeEdits {
  return presentationEdits(
    base,
    valuesFromRegistry(values),
    structural,
    Object.fromEntries(defaults),
  );
}

/** Whether two overlays are the same. Both are sorted, so text is enough. */
export function sameEdits(a: ResumeEdits, b: ResumeEdits): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

/**
 * Structural equality for the small, plain, JSON-shaped values this feature
 * compares — a document style, a formats list. Both sides are produced by this
 * app in a stable key order, so serializing is enough and is a great deal easier
 * to reason about than a hand-written deep compare.
 */
export function same(a: unknown, b: unknown): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
