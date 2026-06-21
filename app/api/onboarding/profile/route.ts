// POST /api/onboarding/profile
// Step 1 of onboarding. Creates the demo user (+ squad) on first call,
// saves the profile form, awards +50 XP / +5 Sparks, sets step -> 2.
import { supabase } from "@/lib/supabase";
import { ok, handle, body, applyStats, logEvent, resolveCampusId, toUserView, ApiError } from "@/lib/db";
import { REWARDS } from "@/lib/game";

interface ProfileBody {
  userId?: string;
  fullName: string; email: string; phone: string; dob: string;
  university: string; city: string; address: string; mockId: string;
}

// Raiffeisen Youth is for ages 18–25 only.
function ageFromDob(dob?: string) {
  if (!dob) return NaN;
  const b = new Date(dob);
  if (isNaN(b.getTime())) return NaN;
  const now = new Date();
  let a = now.getFullYear() - b.getFullYear();
  const m = now.getMonth() - b.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < b.getDate())) a--;
  return a;
}

export async function POST(req: Request) {
  return handle(async () => {
    const b = await body<ProfileBody>(req);

    // Age gate: reject (400) before creating/updating any user.
    const age = ageFromDob(b.dob);
    if (Number.isNaN(age) || age < 18 || age > 25) {
      throw new ApiError("User is not eligible for Raiffeisen Youth. Age must be between 18 and 25.", 400);
    }

    const firstName = (b.fullName || "").trim().split(/\s+/)[0] || "You";
    const campusId = await resolveCampusId(b.university);

    let userId = b.userId;

     if (!userId) {
      // First time: create a squad for this player, then the user.
      const { data: squad } = await supabase
        .from("squads").insert({ name: "Campus Savers", goal: 100, progress: 65 })
        .select("id").single();

      const { data: user } = await supabase.from("users").insert({
        full_name: b.fullName, email: b.email, phone: b.phone, dob: b.dob || null,
        university: b.university, campus_id: campusId, city: b.city,
        address: b.address, mock_id: b.mockId,
        onboarding_step: 2, xp: REWARDS.profile.xp, sparks: REWARDS.profile.sparks,
        squad_id: squad!.id,
      }).select("*").single();

      if (!user?.id) {
        throw new ApiError("User could not be created", 500);
      }

      const createdUserId = user.id;

      // Seed the squad with the player + two friends.
      await supabase.from("squad_members").insert([
        { squad_id: squad!.id, name: firstName, is_user: true },
        { squad_id: squad!.id, name: "Drini", is_user: false },
        { squad_id: squad!.id, name: "Sara", is_user: false },
      ]);

      await logEvent(createdUserId, "profile_completed", { firstName, university: b.university });
      return ok({ user: toUserView(user) });
    }
    // Returning user: update profile fields, then add the rewards.
    await supabase.from("users").update({
      full_name: b.fullName, email: b.email, phone: b.phone, dob: b.dob || null,
      university: b.university, campus_id: campusId, city: b.city,
      address: b.address, mock_id: b.mockId,
    }).eq("id", userId);

    const user = await applyStats(userId, {
      xp: REWARDS.profile.xp, sparks: REWARDS.profile.sparks, onboarding_step: 2,
    });
    await logEvent(userId, "profile_completed", { firstName });
    return ok({ user: toUserView(user) });
  });
}
