import { randomUUID } from 'node:crypto';
import {
  ApplicationLimitError,
  withDocument,
  withoutDocument,
  type ActivityRecord,
  type ApplicationRecord,
  type DocumentKind,
  type DocumentLinkIndexEntry,
} from '@resumegraph/core';
import type { RunsDeps } from '../composition.js';

type Deps = Pick<RunsDeps, 'applicationStore'>;

/**
 * Every application the owner has, archived ones included. At the account cap
 * this is a bounded scan, and it is the reverse index: links live on the
 * application, so "which applications hold this document" is answered here
 * rather than kept in a second copy that could drift (#125).
 */
export async function allApplications(
  deps: Deps,
  owner: string,
): Promise<ApplicationRecord[]> {
  const out: ApplicationRecord[] = [];
  for (const archived of [false, true]) {
    let cursor: string | undefined;
    do {
      const page = await deps.applicationStore.list(owner, {
        archived,
        limit: 200,
        cursor,
      });
      out.push(...page.items);
      cursor = page.next_cursor;
    } while (cursor);
  }
  return out;
}

const linkEntry = (
  owner: string,
  application_id: string,
  kind: 'document_linked' | 'document_unlinked',
  document: { kind: DocumentKind; id: string },
): ActivityRecord => ({
  id: randomUUID(),
  owner_id: owner,
  application_id,
  at: new Date().toISOString(),
  kind,
  document,
});

/** Link a document; idempotent. Null when the application is missing. */
export async function linkDocumentTo(
  deps: Deps,
  owner: string,
  application_id: string,
  kind: DocumentKind,
  id: string,
): Promise<ApplicationRecord | null> {
  return deps.applicationStore.mutate(owner, application_id, (current) => {
    const result = withDocument(current, kind, id, new Date());
    if (!result.ok) throw new ApplicationLimitError('documents');
    if (!result.changed) return 'unchanged';
    return {
      next: result.next,
      put: [linkEntry(owner, application_id, 'document_linked', { kind, id })],
    };
  });
}

export async function unlinkDocumentFrom(
  deps: Deps,
  owner: string,
  application_id: string,
  kind: DocumentKind,
  id: string,
): Promise<ApplicationRecord | null> {
  return deps.applicationStore.mutate(owner, application_id, (current) => {
    const next = withoutDocument(current, kind, id, new Date());
    if (!next) return 'unchanged';
    return {
      next,
      put: [
        linkEntry(owner, application_id, 'document_unlinked', { kind, id }),
      ],
    };
  });
}

const holds = (app: ApplicationRecord, kind: DocumentKind, id: string) =>
  (app.documents ?? []).some((d) => d.kind === kind && d.id === id) ||
  (kind === 'resume' && app.submission?.run_id === id) ||
  (kind === 'cover_letter' && app.submission?.cover_letter_id === id);

/** The applications holding a document, as a link or as what was sent. */
export async function applicationsHolding(
  deps: Deps,
  owner: string,
  kind: DocumentKind,
  id: string,
): Promise<ApplicationRecord[]> {
  return (await allApplications(deps, owner)).filter((a) => holds(a, kind, id));
}

/** A document was deleted: no application may still point at it. */
export async function unlinkDocumentEverywhere(
  deps: Deps,
  owner: string,
  kind: DocumentKind,
  id: string,
): Promise<number> {
  const holding = await applicationsHolding(deps, owner, kind, id);
  for (const app of holding) {
    await unlinkDocumentFrom(deps, owner, app.id, kind, id);
  }
  return holding.length;
}

/**
 * Which application each document belongs to, for the library's chips: ids,
 * role, company and stage only — never posting text or notes.
 */
export async function documentLinkIndex(
  deps: Deps,
  owner: string,
): Promise<DocumentLinkIndexEntry[]> {
  const entries: DocumentLinkIndexEntry[] = [];
  for (const app of await allApplications(deps, owner)) {
    if (app.archived) continue;
    for (const doc of app.documents ?? []) {
      entries.push({
        kind: doc.kind,
        id: doc.id,
        application_id: app.id,
        title: app.title,
        company: app.company,
        stage: app.stage,
      });
    }
  }
  return entries;
}
