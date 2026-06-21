// GET /api/user/:id
// Full snapshot the frontend uses as its single source of truth.
import { supabase } from "@/lib/supabase";
import { ok, handle, getUser, toUserView } from "@/lib/db";

// `ctx` typed loosely so it works on Next 14 (sync params) and 15 (async).
export async function GET(_req: Request, ctx: any) {
  return handle(async () => {
    const { id } = await ctx.params;
    const user = await getUser(id);

    const [campusRes, squadRes, membersRes, missionsRes, doneRes, leaderboardRes, rewardsRes, redemptionsRes] =
      await Promise.all([
        user.campus_id ? supabase.from("campuses").select("*").eq("id", user.campus_id).single() : Promise.resolve({ data: null }),
        user.squad_id ? supabase.from("squads").select("*").eq("id", user.squad_id).single() : Promise.resolve({ data: null }),
        user.squad_id ? supabase.from("squad_members").select("*").eq("squad_id", user.squad_id).order("created_at") : Promise.resolve({ data: [] }),
        supabase.from("missions").select("*").order("created_at"),
        supabase.from("user_missions").select("mission_id").eq("user_id", id),
        supabase.from("campuses").select("*").order("xp", { ascending: false }),
        supabase.from("rewards").select("*").order("cost"),
        supabase.from("redemptions").select("reward_id").eq("user_id", id),
      ]);

    const doneIds = new Set((doneRes.data ?? []).map((r: any) => r.mission_id));
    const redeemedIds = new Set((redemptionsRes.data ?? []).map((r: any) => r.reward_id));
    const missions = (missionsRes.data ?? []).map((m: any) => ({ ...m, done: doneIds.has(m.id) }));
    const rewards = (rewardsRes.data ?? []).map((r: any) => ({ ...r, redeemed: redeemedIds.has(r.id) }));

    return ok({
      user: toUserView(user),
      campus: campusRes.data,
      squad: squadRes.data,
      members: membersRes.data ?? [],
      missions,
      leaderboard: leaderboardRes.data ?? [],
      rewards,
    });
  });
}
