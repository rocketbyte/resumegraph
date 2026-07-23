import { CORE_PACKAGE } from './core.js';

describe('@cvgs/core', () => {
  it('exposes its package marker', () => {
    expect(CORE_PACKAGE).toEqual('@cvgs/core');
  });
});
