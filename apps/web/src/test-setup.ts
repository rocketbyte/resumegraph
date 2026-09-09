import { configure } from '@testing-library/react';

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
