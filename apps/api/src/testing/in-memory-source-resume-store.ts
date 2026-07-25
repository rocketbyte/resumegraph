/**
 * Tests use the same in-memory `SourceResumeStore` the no-Firebase dev run uses,
 * so owner-scoping is exercised against one implementation rather than a fake
 * that could drift from it.
 */
export { createInMemorySourceResumeStore } from '../dev/memory.js';
