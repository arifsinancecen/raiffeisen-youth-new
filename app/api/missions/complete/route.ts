// POST /api/missions/complete  { userId, missionKey }
// Marks a mission done (idempotent) and grants its XP/Sparks.
import { supabase } from "@/lib/supabase";
import { ok, fail, handle, body, applyStats, logEvent, ApiError, toUserView } from "@/lib/db";

export async function POST(req: Request) {
  return handle(async () => {
    const b = await body<{ userId: string; missionKey: string }>(req);
    if (!b.userId || !b.missionKey) throw new ApiError("Missing userId or missionKey");

    const { data: mission } = await supabase
      .from("missions").select("*").eq("key", b.missionKey).single();
    if (!mission) return fail("Unknown mission", 404);

    // unique(user_id, mission_id) makes this safe to call twice.
    const { error: insErr } = await supabase
      .from("user_missions").insert({ user_id: b.userId, mission_id: mission.id });
    if (insErr) return fail("Mission already completed.", 409);

    const user = await applyStats(b.userId, { xp: mission.xp, sparks: mission.sparks });
    await logEvent(b.userId, "mission_complete", { mission: mission.key });
    return ok({ user: toUserView(user), mission });
  });
}
