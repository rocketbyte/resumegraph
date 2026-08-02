/**
 * The in-memory `CareerProfileStore`, re-exported from where the dev adapters
 * live so route tests keep their conventional `testing/` import path and there
 * is only ONE implementation of the conflict rule to keep honest.
 */
export { createInMemoryCareerProfileStore } from '../dev/memory.js';
