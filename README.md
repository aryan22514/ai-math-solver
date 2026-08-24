# AI Math Solver Agent

An agentic AI-powered math solver that breaks down problems step-by-step, generates practice questions, and adapts difficulty to your skill level.

Built with **TypeScript**, **Express**, and **Gemini's function-calling API** to demonstrate agentic AI patterns — the agent plans, acts, observes, and decides using structured tool calls.

![Architecture](https://img.shields.io/badge/Pattern-Agentic_AI-blueviolet)
![TypeScript](https://img.shields.io/badge/TypeScript-5.5-blue)
![License](https://img.shields.io/badge/License-MIT-green)

## How the Agent Works

```
User Problem
     |
     v
[1. CLASSIFY] --> Identify domain (algebra, calculus, etc.) & difficulty
     |
     v
[2. EXPLAIN]  --> Explain the relevant concept/theorem
     |
     v
[3. SOLVE]    --> Step-by-step solution via tool calls
     |            Each step: expression + explanation
     v
[4. VERIFY]   --> Check answer via substitution or alternative method
     |
     |--- Fail? --> Re-plan and re-solve from error point
     |
     v
  Solution
```

The agent uses an **agentic loop** — it doesn't generate the entire solution in one shot. Instead, it iteratively calls tools (`classify_problem`, `solve_step`, `verify_solution`, etc.) and uses each observation to decide the next action. This makes the reasoning transparent and auditable.

## Features

- **Step-by-step solutions** — Each step has a clear expression and student-friendly explanation
- **Progressive hints** — 3 hint levels (subtle nudge → method suggestion → first step revealed)
- **Practice generation** — Creates similar problems to reinforce the concept
- **Adaptive difficulty** — Tracks your performance and adjusts (easy → medium → hard → olympiad)
- **Multi-domain** — Algebra, Calculus, Probability, Trigonometry, Linear Algebra, Number Theory, Geometry
- **Agentic architecture** — Plan → Act → Observe → Decide loop with tool calling

## Agent Tools

| Tool | Purpose |
|------|---------|
| `classify_problem` | Identifies math domain and difficulty level |
| `solve_step` | Records one logical step of the solution |
| `verify_solution` | Checks the answer using an alternative method |
| `explain_concept` | Explains the underlying theorem/formula |
| `provide_hint` | Gives progressive hints without revealing the answer |
| `generate_practice` | Creates similar problems for practice |

## Quick Start

```bash
# Clone
git clone https://github.com/aryan22514/ai-math-solver.git
cd ai-math-solver

# Install
npm install

# Configure
cp .env.example .env
# Add your Gemini API key to .env

# Run
npm run dev

# Open http://localhost:3000
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/solve` | Solve a problem step-by-step |
| POST | `/api/hint` | Get a progressive hint (levels 1-3) |
| POST | `/api/practice` | Generate practice problems |
| POST | `/api/session` | Start a learning session |
| GET | `/api/session/:id` | Get session progress & stats |
| POST | `/api/session/:id/attempt` | Record attempt & adapt difficulty |

### Example: Solve a Problem

```bash
curl -X POST http://localhost:3000/api/solve \
  -H "Content-Type: application/json" \
  -d '{"problem": "Solve x^2 - 5x + 6 = 0"}'
```

Response includes classified domain, difficulty, solution steps with expressions and explanations, and the verified final answer.

## Project Structure

```
ai-math-solver/
├── src/
│   ├── agent/
│   │   ├── solver.ts      # Core agentic loop with tool calling
│   │   ├── session.ts     # Adaptive difficulty & progress tracking
│   │   └── tools.ts       # Tool definitions for the AI agent
│   ├── api/
│   │   └── routes.ts      # Express REST endpoints
│   ├── models/
│   │   └── types.ts       # TypeScript type definitions
│   └── index.ts           # App entry point
├── public/
│   └── index.html         # Frontend UI
├── package.json
├── tsconfig.json
└── .env.example
```

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **API:** Express.js
- **AI:** Google Gemini 2.0 Flash with function calling (agentic pattern)
- **Frontend:** Vanilla HTML/CSS/JS

## License

MIT
