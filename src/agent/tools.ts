/**
 * Math Agent Tools
 *
 * These are the tools the AI agent can call during its reasoning loop.
 * Each tool performs a specific mathematical operation and returns
 * structured output the agent uses to build the step-by-step solution.
 */

import { Type, type FunctionDeclaration } from "@google/genai";

// Tool definitions passed to Gemini so it knows what it can call
export const MATH_TOOLS: FunctionDeclaration[] = [
  {
    name: "classify_problem",
    description:
      "Classify a math problem into its domain (algebra, calculus, probability, trigonometry, linear-algebra, number-theory, geometry) and assess difficulty (easy, medium, hard, olympiad).",
    parameters: {
      type: Type.OBJECT,
      properties: {
        problem: { type: Type.STRING, description: "The math problem text" },
        domain: { type: Type.STRING, description: "The math domain" },
        difficulty: { type: Type.STRING, description: "The difficulty level" },
      },
      required: ["problem", "domain", "difficulty"],
    },
  },
  {
    name: "solve_step",
    description:
      "Solve one step of the math problem. Each call should represent a single logical step in the solution. Include the mathematical expression and a clear explanation.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        stepNumber: { type: Type.NUMBER, description: "Step number (1-based)" },
        description: {
          type: Type.STRING,
          description: "Brief label for this step (e.g., 'Factor the quadratic')",
        },
        expression: {
          type: Type.STRING,
          description: "The mathematical expression or equation for this step",
        },
        explanation: {
          type: Type.STRING,
          description:
            "Detailed explanation of what we did and why, written for a student",
        },
      },
      required: ["stepNumber", "description", "expression", "explanation"],
    },
  },
  {
    name: "verify_solution",
    description:
      "Verify the final answer by substituting it back or using an alternative method. Returns whether the solution checks out.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        originalProblem: { type: Type.STRING, description: "The original problem" },
        proposedAnswer: { type: Type.STRING, description: "The answer to verify" },
        verificationMethod: {
          type: Type.STRING,
          description: "How we are verifying (substitution, alternative method, etc.)",
        },
      },
      required: ["originalProblem", "proposedAnswer", "verificationMethod"],
    },
  },
  {
    name: "generate_practice",
    description:
      "Generate a similar practice problem at the specified difficulty level. The problem should test the same concept but with different numbers/variables.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        domain: { type: Type.STRING, description: "Math domain" },
        difficulty: { type: Type.STRING, description: "Difficulty level" },
        concept: {
          type: Type.STRING,
          description: "The specific concept to practice (e.g., 'quadratic factoring')",
        },
        count: {
          type: Type.NUMBER,
          description: "Number of practice problems to generate (1-5)",
        },
      },
      required: ["domain", "difficulty", "concept", "count"],
    },
  },
  {
    name: "provide_hint",
    description:
      "Provide a progressive hint for a problem without revealing the full answer. Hints should guide the student toward the solution method.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        problem: { type: Type.STRING, description: "The problem to hint at" },
        hintLevel: {
          type: Type.NUMBER,
          description: "Hint level 1-3 (1=subtle nudge, 2=method suggestion, 3=first step revealed)",
        },
      },
      required: ["problem", "hintLevel"],
    },
  },
  {
    name: "explain_concept",
    description:
      "Explain the underlying mathematical concept needed to solve this type of problem. Include the relevant formula or theorem.",
    parameters: {
      type: Type.OBJECT,
      properties: {
        concept: {
          type: Type.STRING,
          description: "The mathematical concept to explain",
        },
        level: {
          type: Type.STRING,
          description: "Explanation depth: 'brief' or 'detailed'",
        },
      },
      required: ["concept"],
    },
  },
];
