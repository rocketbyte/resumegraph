import { APPLICATION_LIMITS } from '@resumegraph/core';
import { SignedOutError, type TrackerClient } from './api.js';
import { draftFrom, toNewApplication, trackedAs } from './draft.js';
import type { RawPosting } from './reader.js';

/** The two right-click actions on selected text (#171). */
export const MENU = {
  tailor: 'rg-tailor',
  save: 'rg-save',
} as const;
export type MenuAction = (typeof MENU)[keyof typeof MENU];

export interface MenuDeps {
  client: TrackerClient;
  signedIn(): Promise<boolean>;
  /** Reads the clicked tab (the menu click grants `activeTab`). */
  readTab(): Promise<RawPosting | null>;
  openTab(url: string): void;
  /** A short mark on the toolbar icon: working, done, or failed. */
  mark(state: 'busy' | 'done' | 'failed' | null): void;
  appUrl: string;
  extensionId: string;
}

const hostOf = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return '';
  }
};

/**
 * Selected text, right-clicked: the selection is the posting the candidate
 * chose. The job is saved to the tracker (or found there), and "tailor" then
 * starts tailoring from the career profile — one tailoring from the allowance,
 * exactly as the app's own button — and opens the app on the run's questions,
 * where the candidate answers before anything is written. Nothing is invented
 * here and nothing is sent until the candidate picks a menu item.
 */
export async function runMenuAction(
  action: MenuAction,
  selectionText: string,
  pageUrl: string,
  pageTitle: string,
  deps: MenuDeps,
): Promise<void> {
  const { client, appUrl } = deps;
  if (!(await deps.signedIn())) {
    deps.openTab(
      `${appUrl}/extension/connect?ext=${encodeURIComponent(deps.extensionId)}`,
    );
    return;
  }
  deps.mark('busy');
  let applicationId: string | undefined;
  try {
    const raw = (await deps.readTab()) ?? { url: pageUrl, pageTitle };
    /* The page's own selection keeps its line breaks; the menu's does not. */
    const posting = (raw.selection ?? selectionText)
      .trim()
      .slice(0, APPLICATION_LIMITS.postingLength);
    const draft = draftFrom(raw);

    applicationId = trackedAs(
      raw.url,
      await client.applications().catch(() => []),
    )?.id;
    if (!applicationId) {
      const firstLine = posting.split('\n')[0]?.trim().slice(0, 120) ?? '';
      const created = await client.create(
        toNewApplication({
          ...draft,
          title: draft.title || firstLine || hostOf(raw.url),
          company: draft.company || hostOf(raw.url) || firstLine,
          posting_text: posting || draft.posting_text,
          stage: 'saved',
        }),
      );
      applicationId = created.id;
    }

    if (action === MENU.save) {
      deps.mark('done');
      return;
    }

    const started = await client.startTailoring(
      applicationId,
      posting || draft.posting_text,
    );
    const id = encodeURIComponent(applicationId);
    if (started.kind === 'started') {
      deps.openTab(
        `${appUrl}/resumes/${encodeURIComponent(started.runId)}/interview`,
      );
    } else if (started.kind === 'failed' && started.runId) {
      /* The run exists and failed: its page offers to retry it. */
      deps.openTab(`${appUrl}/resumes/${encodeURIComponent(started.runId)}`);
    } else {
      /* No profile to tailor from, no tailorings left, or a failure before a
         run existed: the app's tailoring flow, on this job, says which. */
      deps.openTab(`${appUrl}/resumes/new?application=${id}`);
    }
    deps.mark(started.kind === 'started' ? 'done' : 'failed');
  } catch (error) {
    if (error instanceof SignedOutError) {
      deps.mark(null);
      deps.openTab(
        `${appUrl}/extension/connect?ext=${encodeURIComponent(deps.extensionId)}`,
      );
      return;
    }
    deps.mark('failed');
    if (applicationId) {
      deps.openTab(
        `${appUrl}/applications/${encodeURIComponent(applicationId)}`,
      );
    }
  }
}
