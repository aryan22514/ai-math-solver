import express from "express";
import cors from "cors";
import path from "path";
import dotenv from "dotenv";
import { MathSolverAgent } from "./agent/solver";
import { createRouter } from "./api/routes";

dotenv.config();

const PORT = parseInt(process.env.PORT || "3000", 10);
const API_KEY = process.env.GEMINI_API_KEY;

if (!API_KEY) {
  console.error("Error: GEMINI_API_KEY is required in .env file");
  console.error("Get a free key at https://aistudio.google.com/apikey");
  console.error("Copy .env.example to .env and add your key");
  process.exit(1);
}

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, "../public")));

// Initialize the agentic solver with Gemini
const agent = new MathSolverAgent(API_KEY);

// Mount API routes
app.use("/api", createRouter(agent));

// Serve frontend
app.get("/", (_req, res) => {
  res.sendFile(path.join(__dirname, "../public/index.html"));
});

app.listen(PORT, () => {
  console.log(`
  ================================================
    AI Math Solver Agent is running!

    Frontend:  http://localhost:${PORT}
    API:       http://localhost:${PORT}/api

    Endpoints:
      POST /api/solve      - Solve a problem step-by-step
      POST /api/hint       - Get a hint (levels 1-3)
      POST /api/practice   - Generate practice problems
      POST /api/session     - Start a learning session
      GET  /api/session/:id - Get session progress
  ================================================
  `);
});
