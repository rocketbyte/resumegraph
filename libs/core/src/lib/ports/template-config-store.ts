import type { TemplateConfig } from '@resumekit/schema';

/**
 * Reads the operator configuration layered over the template catalog.
 *
 * Carries no personal data: this is product configuration, identical for every
 * account, which is why the endpoint that serves it is not owner-scoped.
 *
 * An implementation SHOULD resolve to an empty list rather than reject when the
 * configuration is absent or unreachable — no configuration means no overrides,
 * and the editor must open either way.
 */
export interface TemplateConfigStore {
  list(): Promise<TemplateConfig[]>;
}
