// POST /api/squad/invite  { userId, friendName? }
// Adds a fake member to THIS user's squad, bumps progress, +20 XP.
import { supabase } from "@/lib/supabase";
import { ok, fail, handle, requireUserId, getUser, applyStats, logEvent, toUserView } from "@/lib/db";
import { REWARDS } from "@/lib/game";

export async function POST(req: Request) {
  return handle(async () => {
    const { userId, data } = await requireUserId(req); // validates userId is present
    const friendName = (data.friendName as string) || "Ana";
    const user = await getUser(userId);
    if (!user.squad_id) return fail("User has no squad", 400);

    const { data: squad } = await supabase.from("squads").select("*").eq("id", user.squad_id).single();
    const newProgress = Math.min(squad!.goal, squad!.progress + REWARDS.invite.progress);

    await supabase.from("squad_members").insert({ squad_id: user.squad_id, name: friendName, is_user: false });
    const { data: updatedSquad } = await supabase
      .from("squads").update({ progress: newProgress }).eq("id", user.squad_id).select("*").single();

    const updatedUser = await applyStats(userId, { xp: REWARDS.invite.xp });
    await logEvent(userId, "squad_invite", { friend: friendName });
    return ok({ user: toUserView(updatedUser), squad: updatedSquad, message: "Friend invited successfully!" });
  });
}
