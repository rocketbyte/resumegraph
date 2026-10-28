import type { AssessmentResult } from '../assessment.js';

/**
 * Each account's assessment results, one record per topic (#146).
 * Owner-scoped on every read; `listPublic` serves a resume link.
 * @pii a score is personal data about performance.
 */
export interface AssessmentResultStore {
  /** The owner's record for a topic, or null. */
  get(owner_id: string, topic_key: string): Promise<AssessmentResult | null>;
  /** Every record the owner has. */
  listByOwner(owner_id: string): Promise<AssessmentResult[]>;
  /** The owner's published records. */
  listPublic(owner_id: string): Promise<AssessmentResult[]>;
  /**
   * Reads the record, applies `next` and writes the result, atomically: two
   * grades at once cannot lose an attempt.
   */
  update(
    owner_id: string,
    topic_key: string,
    next: (current: AssessmentResult | null) => AssessmentResult,
  ): Promise<AssessmentResult>;
  /** Publishes or withdraws the record; null when there is none. */
  setPublic(
    owner_id: string,
    topic_key: string,
    isPublic: boolean,
  ): Promise<AssessmentResult | null>;
  /** Deletes the record; false when there was none. */
  remove(owner_id: string, topic_key: string): Promise<boolean>;
  /** Deletes every record the owner has; yields how many. Account deletion only. */
  removeAllForOwner(owner_id: string): Promise<number>;
}
