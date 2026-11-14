import type { TemplateConfig } from '@resumekit/schema';

/**
 * Reads the operator configuration layered over the template catalog.
 *
 * Carries no personal data: this is product configuration, identical for every
 * account, which is why the endpoint that serves it is not owner-scoped.
 *
 * An absent configuration resolves to an empty list — no configuration means no
 * overrides. An unreachable one rejects: `GET /templates` reports the failure and
 * still answers with the catalog, so the editor opens either way and the outage
 * is seen.
 */
export interface TemplateConfigStore {
  list(): Promise<TemplateConfig[]>;
}
