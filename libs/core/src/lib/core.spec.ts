import * as schema from '@resumekit/schema';
import * as core from '../index.js';
import { CORE_PACKAGE } from './core.js';

describe('@resumegraph/core', () => {
  it('exposes its package marker', () => {
    expect(CORE_PACKAGE).toEqual('@resumegraph/core');
  });

  it('re-exports the resume schemas rather than defining a second copy', () => {
    expect(core.TEMPLATES).toBe(schema.TEMPLATES);
    expect(core.ResumeObjectSchema).toBe(schema.ResumeObjectSchema);
    expect(core.LocaleSchema).toBe(schema.LocaleSchema);
  });
});
