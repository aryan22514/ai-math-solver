export interface MathProblem {
  id: string;
  input: string;
  domain: MathDomain;
  difficulty: Difficulty;
  solution: SolutionStep[];
  finalAnswer: string;
  timestamp: number;
}

export interface SolutionStep {
  stepNumber: number;
  description: string;
  expression: string;
  explanation: string;
}

export interface PracticeQuestion {
  id: string;
  question: string;
  domain: MathDomain;
  difficulty: Difficulty;
  hint: string;
  answer: string;
}

export interface UserSession {
  id: string;
  solvedProblems: string[];
  correctAnswers: number;
  totalAttempts: number;
  currentDifficulty: Difficulty;
  domainScores: Record<MathDomain, number>;
}

export interface AgentAction {
  tool: string;
  input: Record<string, unknown>;
  output: unknown;
}

export interface AgentStep {
  thought: string;
  action: AgentAction | null;
  observation: string;
}

export type MathDomain =
  | "algebra"
  | "calculus"
  | "probability"
  | "trigonometry"
  | "linear-algebra"
  | "number-theory"
  | "geometry";

export type Difficulty = "easy" | "medium" | "hard" | "olympiad";
