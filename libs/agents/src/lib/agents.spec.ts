import { AGENTS_DEPENDS_ON } from './agents.js';

describe('@cvgs/agents', () => {
  it('depends on @cvgs/core', () => {
    expect(AGENTS_DEPENDS_ON).toEqual('@cvgs/core');
  });
});
