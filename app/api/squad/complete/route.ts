// POST /api/squad/complete  { userId }
// Marks the squad quest done, +50 XP / +15 Sparks.
import { supabase } from "@/lib/supabase";
import { ok, fail, handle, requireUserId, getUser, applyStats, logEvent, toUserView } from "@/lib/db";
import { REWARDS } from "@/lib/game";

export async function POST(req: Request) {
  return handle(async () => {
    const { userId } = await requireUserId(req);
    const user = await getUser(userId);
    if (!user.squad_id) return fail("User has no squad", 400);

    const { data: squad } = await supabase
      .from("squads").update({ quest_done: true })
      .eq("id", user.squad_id).select("*").single();
    // set progress to the goal so the bar is full
    await supabase.from("squads").update({ progress: squad!.goal }).eq("id", user.squad_id);

    const updatedUser = await applyStats(userId, { xp: REWARDS.squadDone.xp, sparks: REWARDS.squadDone.sparks });
    await logEvent(userId, "squad_complete", {});
    return ok({ user: toUserView(updatedUser), squad: { ...squad, progress: squad!.goal }, message: "Squad quest complete!" });
  });
}
