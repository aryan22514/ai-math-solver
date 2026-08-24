/**
 * Session Manager
 *
 * Tracks user progress across problems, adapts difficulty based on
 * performance, and maintains domain-specific scores.
 *
 * Difficulty adaptation logic:
 *   - 3 correct in a row at current level -> increase difficulty
 *   - 2 wrong in a row at current level -> decrease difficulty
 *   - Domain scores track accuracy per math domain (0-100)
 */

import { v4 as uuidv4 } from "uuid";
import { UserSession, Difficulty, MathDomain } from "../models/types";

const DIFFICULTY_ORDER: Difficulty[] = ["easy", "medium", "hard", "olympiad"];

const ALL_DOMAINS: MathDomain[] = [
  "algebra",
  "calculus",
  "probability",
  "trigonometry",
  "linear-algebra",
  "number-theory",
  "geometry",
];

export class SessionManager {
  private sessions: Map<string, UserSession> = new Map();
  private streaks: Map<string, { correct: number; wrong: number }> = new Map();

  createSession(): UserSession {
    const session: UserSession = {
      id: uuidv4(),
      solvedProblems: [],
      correctAnswers: 0,
      totalAttempts: 0,
      currentDifficulty: "medium",
      domainScores: ALL_DOMAINS.reduce(
        (acc, domain) => ({ ...acc, [domain]: 50 }),
        {} as Record<MathDomain, number>
      ),
    };

    this.sessions.set(session.id, session);
    this.streaks.set(session.id, { correct: 0, wrong: 0 });

    return session;
  }

  getSession(id: string): UserSession | undefined {
    return this.sessions.get(id);
  }

  recordAttempt(sessionId: string, domain: MathDomain, correct: boolean): UserSession | undefined {
    const session = this.sessions.get(sessionId);
    const streak = this.streaks.get(sessionId);

    if (!session || !streak) return undefined;

    session.totalAttempts++;
    if (correct) {
      session.correctAnswers++;
      streak.correct++;
      streak.wrong = 0;

      // Increase domain score (capped at 100)
      session.domainScores[domain] = Math.min(
        100,
        session.domainScores[domain] + 10
      );

      // Level up after 3 correct in a row
      if (streak.correct >= 3) {
        session.currentDifficulty = this.increaseDifficulty(session.currentDifficulty);
        streak.correct = 0;
      }
    } else {
      streak.wrong++;
      streak.correct = 0;

      // Decrease domain score (floored at 0)
      session.domainScores[domain] = Math.max(
        0,
        session.domainScores[domain] - 15
      );

      // Level down after 2 wrong in a row
      if (streak.wrong >= 2) {
        session.currentDifficulty = this.decreaseDifficulty(session.currentDifficulty);
        streak.wrong = 0;
      }
    }

    return session;
  }

  getRecommendedDomain(sessionId: string): MathDomain {
    const session = this.sessions.get(sessionId);
    if (!session) return "algebra";

    // Recommend the domain with the lowest score (needs most practice)
    let weakest: MathDomain = "algebra";
    let lowestScore = Infinity;

    for (const [domain, score] of Object.entries(session.domainScores)) {
      if (score < lowestScore) {
        lowestScore = score;
        weakest = domain as MathDomain;
      }
    }

    return weakest;
  }

  private increaseDifficulty(current: Difficulty): Difficulty {
    const idx = DIFFICULTY_ORDER.indexOf(current);
    return idx < DIFFICULTY_ORDER.length - 1
      ? DIFFICULTY_ORDER[idx + 1]
      : current;
  }

  private decreaseDifficulty(current: Difficulty): Difficulty {
    const idx = DIFFICULTY_ORDER.indexOf(current);
    return idx > 0 ? DIFFICULTY_ORDER[idx - 1] : current;
  }
}
