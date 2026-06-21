// POST /api/onboarding/verify  { userId }
// Step 2: simulated KYC. Awards +150 XP / +10 Sparks, sets step -> 3.
import { ok, handle, requireUserId, applyStats, logEvent, toUserView } from "@/lib/db";
import { REWARDS } from "@/lib/game";

export async function POST(req: Request) {
  return handle(async () => {
    const { userId } = await requireUserId(req);
    const user = await applyStats(userId, {
      xp: REWARDS.verify.xp, sparks: REWARDS.verify.sparks, onboarding_step: 3,
    });
    await logEvent(userId, "verification_completed", {});
    return ok({ user: toUserView(user), message: "Vault unlocked. Identity verified for the demo." });
  });
}
