import { Router, Request, Response } from "express";
import multer from "multer";
import { MathSolverAgent } from "../agent/solver";
import { SessionManager } from "../agent/session";
import { MathDomain } from "../models/types";

// Configure multer for in-memory file uploads (max 10MB)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith("image/")) {
      cb(null, true);
    } else {
      cb(new Error("Only image files are allowed"));
    }
  },
});

export function createRouter(agent: MathSolverAgent): Router {
  const router = Router();
  const sessions = new SessionManager();

  /**
   * POST /api/solve
   * Solve a math problem step by step
   *
   * Accepts either JSON body { problem: string } or
   * multipart form data with an "image" file and optional "problem" text
   */
  router.post("/solve", upload.single("image"), async (req: Request, res: Response) => {
    try {
      const problem = req.body.problem || "";
      const file = req.file;

      if (!problem && !file) {
        res.status(400).json({ error: "Please provide a math problem (text or image)" });
        return;
      }

      // Build image data if an image was uploaded
      let imageData: { base64: string; mimeType: string } | undefined;
      if (file) {
        imageData = {
          base64: file.buffer.toString("base64"),
          mimeType: file.mimetype,
        };
      }

      const solution = await agent.solve(problem, imageData);

      // Track in session if provided
      const sessionId = req.body.sessionId;
      if (sessionId) {
        const session = sessions.getSession(sessionId);
        if (session) {
          session.solvedProblems.push(solution.id);
        }
      }

      res.json({ success: true, solution });
    } catch (err) {
      console.error("Solve error:", err);
      res.status(500).json({ error: "Failed to solve problem" });
    }
  });

  /**
   * POST /api/hint
   * Get a progressive hint without the full solution
   *
   * Body: { problem: string, level?: number (1-3) }
   */
  router.post("/hint", async (req: Request, res: Response) => {
    try {
      const { problem, level = 1 } = req.body;

      if (!problem) {
        res.status(400).json({ error: "Please provide a math problem" });
        return;
      }

      const hint = await agent.getHint(problem, level);
      res.json({ success: true, ...hint });
    } catch (err) {
      console.error("Hint error:", err);
      res.status(500).json({ error: "Failed to generate hint" });
    }
  });

  /**
   * POST /api/practice
   * Generate practice problems for a specific domain and difficulty
   *
   * Body: { domain: string, difficulty?: string, concept: string, count?: number }
   */
  router.post("/practice", async (req: Request, res: Response) => {
    try {
      const { domain, difficulty, concept, count = 3 } = req.body;

      if (!concept) {
        res.status(400).json({ error: "Please provide a concept to practice" });
        return;
      }

      const problems = await agent.generatePractice(
        domain || "algebra",
        difficulty || "medium",
        concept,
        Math.min(count, 5)
      );

      res.json({ success: true, problems });
    } catch (err) {
      console.error("Practice error:", err);
      res.status(500).json({ error: "Failed to generate practice problems" });
    }
  });

  /**
   * POST /api/session
   * Create a new learning session that tracks progress
   */
  router.post("/session", (_req: Request, res: Response) => {
    const session = sessions.createSession();
    res.json({ success: true, session });
  });

  /**
   * GET /api/session/:id
   * Get session progress and stats
   */
  router.get("/session/:id", (req: Request, res: Response) => {
    const session = sessions.getSession(req.params.id);
    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    const recommended = sessions.getRecommendedDomain(req.params.id);
    res.json({ success: true, session, recommendedDomain: recommended });
  });

  /**
   * POST /api/session/:id/attempt
   * Record a practice attempt result to adapt difficulty
   *
   * Body: { domain: string, correct: boolean }
   */
  router.post("/session/:id/attempt", (req: Request, res: Response) => {
    const { domain, correct } = req.body;

    const session = sessions.recordAttempt(
      req.params.id,
      domain as MathDomain,
      correct
    );

    if (!session) {
      res.status(404).json({ error: "Session not found" });
      return;
    }

    res.json({
      success: true,
      session,
      recommendedDomain: sessions.getRecommendedDomain(req.params.id),
    });
  });

  return router;
}
