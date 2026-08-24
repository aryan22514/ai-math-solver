/**
 * Math Solver Agent
 *
 * Implements an agentic loop (Plan -> Act -> Observe -> Decide) to solve
 * math problems step by step. The agent uses tool-calling to break down
 * its reasoning into discrete, auditable steps.
 *
 * Architecture:
 *   User Input -> Classify -> Plan Solution -> Solve Steps -> Verify -> Output
 *                                   ^                            |
 *                                   |____ Re-plan if verify fails |
 */

import { GoogleGenAI, FunctionCallingConfigMode } from "@google/genai";
import { v4 as uuidv4 } from "uuid";
import { MATH_TOOLS } from "./tools";
import {
  MathProblem,
  SolutionStep,
  PracticeQuestion,
  MathDomain,
  Difficulty,
  AgentStep,
} from "../models/types";

const SYSTEM_PROMPT = `You are an expert math tutor agent. Your job is to solve math problems step-by-step, making each step clear enough for a student to follow.

You handle ALL types of math problems:
- Short equations (e.g., "Solve x^2 - 5x + 6 = 0")
- Long word problems (e.g., train speed problems, mixture problems, age problems)
- Multi-part textbook questions with sub-parts (a, b, c, etc.)
- Problems from uploaded images (photos of textbooks, handwritten problems, worksheets)

Your approach:
1. CLASSIFY the problem first — identify the domain and difficulty
2. EXPLAIN the relevant concept/theorem briefly
3. For word problems: first extract the key information and set up the equations, then solve
4. SOLVE step by step — each step should be one logical operation
5. VERIFY your answer using substitution or an alternative method
6. If verification fails, re-solve from where the error occurred

Rules:
- Every step must have a clear expression AND an explanation
- Use proper mathematical notation in expressions
- Explain the "why" not just the "what" — a student should learn the method
- For word problems, the first step should always translate the words into mathematical equations
- For image inputs, first read and state the problem clearly before solving
- Always verify your final answer
- If a problem has multiple solution methods, use the most intuitive one
- For multi-part questions, solve each part as separate numbered steps

You MUST use the provided tools for each action. Do not just write out the solution in text — call the tools so the solution is structured.`;

export class MathSolverAgent {
  private genAI: GoogleGenAI;
  private modelName: string;

  constructor(apiKey: string, modelName: string = "gemini-3.6-flash") {
    this.genAI = new GoogleGenAI({ apiKey });
    this.modelName = modelName;
  }

  /**
   * Main agentic loop — solves a problem through iterative tool calls
   * Accepts optional image data (base64) for solving from a photo
   */
  async solve(problemText: string, imageData?: { base64: string; mimeType: string }): Promise<MathProblem> {
    const steps: SolutionStep[] = [];
    const agentTrace: AgentStep[] = [];
    let domain: MathDomain = "algebra";
    let difficulty: Difficulty = "medium";
    let finalAnswer = "";

    const chat = this.genAI.chats.create({
      model: this.modelName,
      config: {
        systemInstruction: SYSTEM_PROMPT,
        tools: [{ functionDeclarations: MATH_TOOLS }],
        toolConfig: {
          functionCallingConfig: { mode: FunctionCallingConfigMode.AUTO },
        },
      },
    });

    // Build the initial message — text + optional image
    const prompt = `Solve this math problem step by step. First classify it, then explain the concept, solve each step using the solve_step tool, and finally verify your answer.\n\nProblem: ${problemText || "(see attached image)"}`;

    const messageParts: any[] = [{ text: prompt }];
    if (imageData) {
      messageParts.push({
        inlineData: {
          data: imageData.base64,
          mimeType: imageData.mimeType,
        },
      });
    }

    // Send the initial problem
    let response = await chat.sendMessage({ message: messageParts });

    // Agentic loop — keep processing until the model stops calling tools
    let iteration = 0;
    const MAX_ITERATIONS = 25;

    while (iteration < MAX_ITERATIONS) {
      iteration++;

      const parts = response.candidates?.[0]?.content?.parts;
      if (!parts) break;

      const functionCalls = parts.filter((p: any) => p.functionCall);

      // If no function calls, the agent is done reasoning
      if (functionCalls.length === 0) {
        const textPart = parts.find((p: any) => p.text);
        if (textPart && textPart.text) {
          finalAnswer = finalAnswer || textPart.text;
        }
        break;
      }

      // Process each function call (Act phase)
      const functionResponses: any[] = [];

      for (const part of functionCalls) {
        const fc = part.functionCall!;
        const args = fc.args as Record<string, unknown>;
        let result: Record<string, unknown>;

        switch (fc.name) {
          case "classify_problem":
            domain = (args.domain as MathDomain) || domain;
            difficulty = (args.difficulty as Difficulty) || difficulty;
            result = {
              domain: args.domain || domain,
              difficulty: args.difficulty || difficulty,
              classified: true,
            };
            break;

          case "solve_step":
            const step: SolutionStep = {
              stepNumber: args.stepNumber as number,
              description: args.description as string,
              expression: args.expression as string,
              explanation: args.explanation as string,
            };
            steps.push(step);
            result = { recorded: true, stepNumber: step.stepNumber };
            break;

          case "verify_solution":
            finalAnswer = args.proposedAnswer as string;
            result = {
              verified: true,
              method: args.verificationMethod,
              answer: args.proposedAnswer,
            };
            break;

          case "explain_concept":
            result = { concept: args.concept, explained: true };
            break;

          case "provide_hint":
            result = { hint_provided: true, level: args.hintLevel };
            break;

          case "generate_practice":
            result = { generated: true, count: args.count };
            break;

          default:
            result = { error: "Unknown tool" };
        }

        functionResponses.push({
          id: fc.id || fc.name,
          name: fc.name,
          response: result,
        });

        agentTrace.push({
          thought: "",
          action: {
            tool: fc.name || "unknown",
            input: args,
            output: result,
          },
          observation: JSON.stringify(result),
        });
      }

      // Feed observations back to agent (Observe phase)
      response = await chat.sendMessage({
        message: functionResponses.map((fr) => ({
          functionResponse: fr,
        })),
      });
    }

    return {
      id: uuidv4(),
      input: problemText,
      domain,
      difficulty,
      solution: steps,
      finalAnswer,
      timestamp: Date.now(),
    };
  }

  /**
   * Generate practice problems similar to a solved problem
   */
  async generatePractice(
    domain: MathDomain,
    difficulty: Difficulty,
    concept: string,
    count: number = 3
  ): Promise<PracticeQuestion[]> {
    const response = await this.genAI.models.generateContent({
      model: this.modelName,
      contents: `You are a math problem generator. Create ${count} practice problems.
Domain: ${domain}
Difficulty: ${difficulty}
Concept: ${concept}

Return a JSON object with a "problems" array where each object has: "question", "hint", "answer"`,
      config: {
        responseMimeType: "application/json",
      },
    });

    try {
      const content = response.text ?? "";
      const parsed = JSON.parse(content);
      const problems = parsed.problems || parsed.questions || [];

      return problems.map(
        (p: { question: string; hint: string; answer: string }) => ({
          id: uuidv4(),
          question: p.question,
          domain,
          difficulty,
          hint: p.hint,
          answer: p.answer,
        })
      );
    } catch {
      return [];
    }
  }

  /**
   * Get a hint for a problem without solving it fully
   */
  async getHint(
    problem: string,
    level: number = 1
  ): Promise<{ hint: string; concept: string }> {
    const hints = [
      "Give a subtle nudge about which method or concept to use, without revealing the steps.",
      "Suggest the specific method/formula to apply and what the first transformation should look like.",
      "Show the first step of the solution and explain why we start there.",
    ];

    const response = await this.genAI.models.generateContent({
      model: this.modelName,
      contents: `You are a math tutor giving hints. ${hints[Math.min(level, 3) - 1]}

Give a level ${level} hint for: ${problem}

Return a JSON object with "hint" and "concept" fields.`,
      config: {
        responseMimeType: "application/json",
      },
    });

    try {
      const content = response.text ?? "";
      return JSON.parse(content);
    } catch {
      return { hint: "Try identifying the type of problem first.", concept: "general" };
    }
  }
}
