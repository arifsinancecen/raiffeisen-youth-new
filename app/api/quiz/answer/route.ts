// POST /api/quiz/answer  { userId, questionId, answerIndex }
// Correct -> +15 XP / +3 Sparks. Wrong -> explanation, no reward.
import { ok, fail, handle, body, applyStats, logEvent, ApiError, toUserView } from "@/lib/db";
import { QUIZ, REWARDS } from "@/lib/game";

export async function POST(req: Request) {
  return handle(async () => {
    const b = await body<{ userId: string; questionId: number; answerIndex: number }>(req);
    if (!b.userId) throw new ApiError("Missing userId");

    const q = QUIZ.find((x) => x.id === b.questionId);
    if (!q) return fail("Unknown question", 404);

    if (b.answerIndex !== q.correct) {
      // wrong: friendly explanation, nothing awarded
      return ok({ correct: false, explanation: q.why });
    }

    const user = await applyStats(b.userId, { xp: REWARDS.quiz.xp, sparks: REWARDS.quiz.sparks });
    await logEvent(b.userId, "quiz_correct", { questionId: q.id });
    return ok({ correct: true, user: toUserView(user), explanation: q.why });
  });
}
