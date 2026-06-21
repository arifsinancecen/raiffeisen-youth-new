// POST /api/campus/contribute  { userId }
// Pushes XP to the user's campus and gives the user +10 XP.
import { supabase } from "@/lib/supabase";
import { ok, handle, requireUserId, getUser, applyStats, addCampusXp, logEvent, toUserView } from "@/lib/db";
import { REWARDS } from "@/lib/game";

export async function POST(req: Request) {
  return handle(async () => {
    const { userId } = await requireUserId(req);
    const user = await getUser(userId);

    await addCampusXp(user.campus_id, REWARDS.contribute.campusXp);
    const updatedUser = await applyStats(userId, { xp: REWARDS.contribute.xp });
    await logEvent(userId, "campus_contribute", { campusId: user.campus_id });

    // return the refreshed leaderboard so the frontend can re-rank
    const { data: leaderboard } = await supabase
      .from("campuses").select("*").order("xp", { ascending: false });

    return ok({ user: toUserView(updatedUser), leaderboard, message: "Your XP helped your campus climb!" });
  });
}
