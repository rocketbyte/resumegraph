export type MilestoneKey = 'first' | 'five' | 'ten' | 'all';

export interface Milestone {
  key: MilestoneKey;
  /** Tests it takes. */
  at: number;
  reached: boolean;
}

/**
 * The ladder for a list (#147), worked out from what it shows and never stored:
 * 1, 5 and 10 tests while they are short of the whole list, then every skill.
 */
export function milestones(taken: number, total: number): Milestone[] {
  const steps: [MilestoneKey, number][] = [
    ['first', 1],
    ['five', 5],
    ['ten', 10],
  ];
  return [
    ...steps.filter(([, at]) => at < total),
    ['all', total] as [MilestoneKey, number],
  ].map(([key, at]) => ({ key, at, reached: taken >= at }));
}
