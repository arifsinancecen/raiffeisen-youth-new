// GET /api/coach?userId=...
// Returns one scripted coach message chosen from the user's current state.
import { supabase } from "@/lib/supabase";
import { ok, handle, getUser, ApiError } from "@/lib/db";
import { coachMessage } from "@/lib/game";

export async function GET(req: Request) {
  return handle(async () => {
    const userId = new URL(req.url).searchParams.get("userId");
    if (!userId) throw new ApiError("Missing userId");
    const user = await getUser(userId);

    const [missionsRes, doneRes, membersRes, leaderboardRes] = await Promise.all([
      supabase.from("missions").select("id"),
      supabase.from("user_missions").select("mission_id").eq("user_id", userId),
      user.squad_id ? supabase.from("squad_members").select("id").eq("squad_id", user.squad_id) : Promise.resolve({ data: [] }),
      supabase.from("campuses").select("id, name").order("xp", { ascending: false }),
    ]);

    const totalMissions = (missionsRes.data ?? []).length;
    const openMissions = totalMissions - (doneRes.data ?? []).length;
    const memberCount = (membersRes.data ?? []).length;
    const campusRank = (leaderboardRes.data ?? []).findIndex((c: any) => c.id === user.campus_id) + 1;

    const message = coachMessage({
      firstName: (user.full_name || "").split(" ")[0],
      streakDays: user.streak_days,
      openMissions,
      squadHasEmptySlot: memberCount < 4,
      campusRank: campusRank || 99,
      sparks: user.sparks,
    });
    return ok({ message });
  });
}
