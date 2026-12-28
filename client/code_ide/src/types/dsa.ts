export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export type PatternId =
  | 'arrays-hashing'
  | 'two-pointers'
  | 'sliding-window'
  | 'stack-queue'
  | 'binary-search'
  | 'trees-graphs'
  | 'dynamic-programming';

export interface ProblemExample {
  input: string;
  output: string;
  explanation?: string;
}

export interface TestCase {
  id: string;
  label?: string;
  args: unknown[];
  expected: unknown;
  hidden?: boolean;
  unordered?: boolean;
}

export interface Problem {
  id: string;
  number: number;
  title: string;
  difficulty: Difficulty;
  pattern: PatternId;
  tags: string[];
  timeComplexity: string;
  spaceComplexity: string;
  description: string;
  examples: ProblemExample[];
  constraints: string[];
  hints: [string, string, string];
  editorial: {
    summary: string;
    steps: string[];
    code: string;
  };
  functionName: string;
  starterCode: string;
  testCases: TestCase[];
}

export interface PatternGuide {
  id: PatternId;
  name: string;
  shortName: string;
  order: number;
  tagline: string;
  description: string;
  color: string;
  whenToUse: string[];
  pitfalls: string[];
  templateTitle: string;
  templateCode: string;
  typicalComplexity: string;
}

export type ProblemStatus = 'todo' | 'attempted' | 'solved';
export type ConfidenceRating = 'again' | 'hard' | 'good' | 'easy';

export interface SubmissionRecord {
  id: string;
  timestamp: string;
  passed: number;
  total: number;
  runtimeMs: number;
  status: 'accepted' | 'wrong_answer' | 'runtime_error' | 'timeout';
}

export interface ReviewEntry {
  nextReviewAt: string; // ISO date
  intervalDays: number;
  confidence: ConfidenceRating;
  lastReviewedAt: string;
}

export interface TestCaseResult {
  testCaseId: string;
  label: string;
  hidden: boolean;
  args: unknown[];
  expected: unknown;
  actual: unknown;
  passed: boolean;
  error?: string;
  errorLine?: number;
  errorStack?: string;
  logs: string[];
  runtimeMs: number;
}

export interface RunnerResult {
  status: 'accepted' | 'wrong_answer' | 'runtime_error' | 'timeout' | 'syntax_error';
  results: TestCaseResult[];
  passedCount: number;
  totalCount: number;
  totalRuntimeMs: number;
  fatalError?: string;
  fatalErrorLine?: number;
  fatalErrorStack?: string;
}
