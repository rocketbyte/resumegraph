import {
  accountExecutive,
  marketingManager,
  seniorAccountant,
  warehouseSupervisor,
} from './business.js';
import type { BenchmarkCase } from './case.js';
import {
  careerChangeTeacher,
  registeredNurse,
  retailShort,
  virologyScientist,
} from './people.js';
import {
  backendEngineer,
  dataEngineer,
  penetrationTester,
  securityAnalystSpanish,
} from './technology.js';

export type { BenchmarkCase } from './case.js';

/**
 * The people the benchmark measures (`ai-cost-and-speed`, #180). All invented:
 * no name, employer, school or posting here belongs to anybody. Never add a
 * real resume, not even an anonymised one.
 */
export const BENCHMARK_CASES: readonly BenchmarkCase[] = [
  backendEngineer,
  seniorAccountant,
  accountExecutive,
  registeredNurse,
  careerChangeTeacher,
  securityAnalystSpanish,
  penetrationTester,
  virologyScientist,
  retailShort,
  marketingManager,
  dataEngineer,
  warehouseSupervisor,
];
