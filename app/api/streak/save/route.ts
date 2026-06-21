// POST /api/streak/save  { userId }
// The hero feature. Moves €0.50 to savings, +1 streak, +25 XP / +5 Sparks,
// and pushes +25 XP to the user's campus.
import { ok, fail, handle, requireUserId, getUser, applyStats, addCampusXp, logEvent, toUserView } from "@/lib/db";
import { REWARDS } from "@/lib/game";

export async function POST(req: Request) {
  return handle(async () => {
    const { userId } = await requireUserId(req);
    const current = await getUser(userId);
    if (Number(current.balance) < REWARDS.streakSave.amount)
      return fail("Not enough balance in this demo.");

    const user = await applyStats(userId, {
      balance: -REWARDS.streakSave.amount,
      savings: REWARDS.streakSave.amount,
      streak: 1,
      xp: REWARDS.streakSave.xp,
      sparks: REWARDS.streakSave.sparks,
    });
    await addCampusXp(user.campus_id, REWARDS.streakSave.campusXp);
    await logEvent(userId, "streak_save", { day: user.streak_days });
    return ok({ user: toUserView(user), message: "Money Streak saved! You're building wealth." });
  });
}
