import { APPLICATION_LIMITS } from '@resumegraph/core';
import { SignedOutError, type TrackerClient } from './api.js';
import { draftFrom, toNewApplication, trackedAs } from './draft.js';
import type { RawPosting } from './reader.js';

/** Session storage: a resume just written in the background, for the popup. */
export const READY_RUN_KEY = 'rg.readyRun';

/** The two right-click actions on selected text (#171). */
export const MENU = {
  /** The "Resume Graph" entry the two actions sit under. */
  root: 'rg-root',
  tailor: 'rg-tailor',
  save: 'rg-save',
} as const;
export type MenuAction = typeof MENU.tailor | typeof MENU.save;

export interface MenuDeps {
  client: TrackerClient;
  signedIn(): Promise<boolean>;
  /** Reads the clicked tab (the menu click grants `activeTab`). */
  readTab(): Promise<RawPosting | null>;
  openTab(url: string): void;
  /** A short mark on the toolbar icon: working, done, or failed. */
  mark(state: 'busy' | 'done' | 'failed' | null): void;
  /** A resume finished in the background: the popup opens on it next. */
  ready(runId: string): Promise<void>;
  /** Waits between looks at a run an earlier click is still writing. */
  sleep(ms: number): Promise<void>;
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

/** How long to keep looking at a resume an earlier click is still writing. */
const WAIT_MS = 10 * 60_000;
const LOOK_EVERY_MS = 8_000;

/**
 * Selected text, right-clicked: the selection is the posting the candidate
 * chose. The job is saved to the tracker (or found there). "Tailor" then writes
 * the resume IN THE BACKGROUND from the career record — no questions, one
 * tailoring from the allowance, exactly as the app's button — and the icon
 * turns to a check when it is in the library. With no career record to write
 * from, or no tailorings left, the app's own tailoring flow opens on the job
 * instead and says why. Nothing is sent until the candidate picks an item.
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
  try {
    let applicationId: string | undefined;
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

    const started = await client.tailorInBackground(applicationId);
    if (started.kind === 'noResume' || started.kind === 'quota') {
      deps.mark(null);
      deps.openTab(
        `${appUrl}/resumes/new?application=${encodeURIComponent(applicationId)}`,
      );
      return;
    }
    if (started.kind === 'failed') {
      deps.mark('failed');
      return;
    }
    let status: string = started.kind === 'ready' ? 'done' : 'writing';
    /* An earlier click is writing it: wait for that one, spend nothing. */
    for (
      const until = Date.now() + WAIT_MS;
      status !== 'done' && status !== 'failed' && Date.now() < until;
    ) {
      await deps.sleep(LOOK_EVERY_MS);
      status = await client.runStatus(started.runId).catch(() => status);
    }
    if (status === 'done') {
      await deps.ready(started.runId);
      deps.mark('done');
    } else {
      deps.mark('failed');
    }
  } catch (error) {
    if (error instanceof SignedOutError) {
      deps.mark(null);
      deps.openTab(
        `${appUrl}/extension/connect?ext=${encodeURIComponent(deps.extensionId)}`,
      );
      return;
    }
    /* The icon says it; the app's notice says which and offers the retry. */
    deps.mark('failed');
  }
}
