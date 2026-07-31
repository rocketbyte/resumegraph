import {
  applyPresentation,
  presentationEdits,
  type EditValue,
  type ResumeEdits,
  type ResumeObject,
} from '@cvgs/core';

/**
 * The one place Craft.js's serialized format is read.
 *
 * Everything downstream — the client, the API, Firestore — receives a domain
 * overlay of `ResumeObject` field paths and never learns that an editor library
 * exists. That is what keeps a stored document independent of a React component
 * name, a resolver key, and a Craft.js major version. See `design.md`,
 * decision 1.
 */

/** The shape of `query.serialize()`: a node map, each node carrying its props. */
interface SerializedNode {
  props?: Record<string, unknown>;
}

/** A blank line is not content — it is a bullet the candidate emptied. */
function cleanList(items: unknown[]): string[] {
  return items
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

/**
 * Read every editable node's current value out of a serialized tree.
 *
 * A node is editable exactly when it carries a `path` prop, so the walk does not
 * need to know which node types exist — adding a fourth editable node needs no
 * change here.
 */
export function valuesFromSerialized(
  serialized: string,
): Record<string, EditValue> {
  let nodes: Record<string, SerializedNode>;
  try {
    nodes = JSON.parse(serialized) as Record<string, SerializedNode>;
  } catch {
    return {};
  }

  const values: Record<string, EditValue> = {};
  for (const node of Object.values(nodes)) {
    const props = node?.props;
    const path = props?.['path'];
    if (typeof path !== 'string') continue;

    if (Array.isArray(props?.['items'])) {
      values[path] = cleanList(props['items']);
    } else if (typeof props?.['value'] === 'string') {
      values[path] = props['value'].trim();
    }
  }
  return values;
}

/**
 * The save path: serialized tree → the overlay that gets stored.
 *
 * Only what differs from the writer's resume survives, so an untouched document
 * stores nothing and a field restored to its original wording stops being an
 * edit rather than becoming one that happens to match.
 */
export function editsFromSerialized(
  serialized: string,
  base: ResumeObject,
): ResumeEdits {
  return presentationEdits(base, valuesFromSerialized(serialized));
}

/**
 * The resume as it should be drawn: the writer's output with the candidate's
 * corrections applied.
 *
 * Falls back to the writer's own resume if the overlay cannot be applied. An
 * overlay is data at rest that can outlive the schema it was written against,
 * and a resume that will not open is a worse failure than an edit that does not
 * show — so the document always renders.
 */
export function presentedResume(
  base: ResumeObject,
  edits: ResumeEdits,
): ResumeObject {
  try {
    return applyPresentation(base, edits);
  } catch {
    return base;
  }
}

/** Whether two overlays are the same. Both are sorted, so text is enough. */
export function sameEdits(a: ResumeEdits, b: ResumeEdits): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}
