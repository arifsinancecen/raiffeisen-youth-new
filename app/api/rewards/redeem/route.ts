// POST /api/rewards/redeem  { userId, rewardKey }
// Checks Sparks, subtracts cost, records a redemption. Errors if too few Sparks.
import { supabase } from "@/lib/supabase";
import { ok, fail, handle, body, getUser, applyStats, logEvent, ApiError, toUserView } from "@/lib/db";

export async function POST(req: Request) {
  return handle(async () => {
    const b = await body<{ userId: string; rewardKey: string }>(req);
    if (!b.userId || !b.rewardKey) throw new ApiError("Missing userId or rewardKey");

    const { data: reward } = await supabase.from("rewards").select("*").eq("key", b.rewardKey).single();
    if (!reward) return fail("Unknown reward", 404);

    const user = await getUser(b.userId);
    if (user.sparks < reward.cost)
      return fail("Earn more Sparks by completing missions.", 400);

    const updatedUser = await applyStats(b.userId, { sparks: -reward.cost });
    await supabase.from("redemptions").insert({ user_id: b.userId, reward_id: reward.id });
    await logEvent(b.userId, "reward_redeem", { reward: reward.key, cost: reward.cost });

    return ok({ user: toUserView(updatedUser), reward, message: `Redeemed: ${reward.name}` });
  });
}
