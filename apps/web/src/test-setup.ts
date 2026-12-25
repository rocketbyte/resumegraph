/* Every template drawn synchronously, as the editor draws one already loaded
   (resumekit loads templates on demand; tests do not wait for a module). */
import '@resumekit/react/all-templates';
import { configure } from '@testing-library/react';
import { beforeEach } from 'vitest';
import { setLocale } from './paraglide/runtime.js';
import { deviceZone, markLocaleUnsaved, setActiveZone } from './i18n/index.js';

/*
 * How long an async query may keep retrying.
 *
 * The companion to `testTimeout: 20_000` in `vite.config.mts`, and the half
 * that was missing. That setting bounds the test as a whole; `findBy*` and
 * `waitFor` are bounded by testing-library's own `asyncUtilTimeout`, which
 * defaults to 1000ms — so under `run-many`, with four projects competing for
 * CPU, a contended async query gave up after one second and reported "unable
 * to find …". An assertion failure, which reads as a broken component rather
 * than a busy machine, which is why raising `testTimeout` alone never settled
 * the flake it was written for.
 *
 * Well under the 20s a real hang would sit under, so a genuine never-renders
 * still fails.
 */
configure({ asyncUtilTimeout: 5_000 });

/**
 * jsdom implements `File` without `Blob.arrayBuffer`, so any code that reads an
 * uploaded file — the intake panel's base64 encoding — fails in tests for a
 * reason that has nothing to do with the code under test. Fill the gap once,
 * here, rather than reshaping tests around a missing browser API.
 */
if (typeof Blob !== 'undefined' && !Blob.prototype.arrayBuffer) {
  Blob.prototype.arrayBuffer = function arrayBuffer(): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.onerror = () => reject(reader.error);
      reader.readAsArrayBuffer(this);
    });
  };
}

/*
 * Every test starts in English: the assertions read the English catalog, and a
 * test that switches language must not leak it into the next one.
 */
beforeEach(() => {
  setLocale('en', { reload: false });
  markLocaleUnsaved(null);
});

/*
 * jsdom implements no `matchMedia`; components that read media queries (the
 * toaster's theme, the mobile breakpoint) get a wide, light, no-preference
 * screen — what every test here was written against.
 */
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

/*
 * Tests write times as this machine's local times, so they run as an account in
 * the same zone; one that is about the two differing says so itself. Without
 * this they would read in the default account zone, and pass or fail by where
 * and when they ran.
 */
beforeEach(() => setActiveZone(deviceZone()));
