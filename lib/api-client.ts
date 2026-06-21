// Frontend helper. Import { api } and call these instead of raw fetch().
// Every call returns the parsed envelope: { ok:true, ... } or { ok:false, error }.

async function post(path: string, payloadBody: object) {
  const res = await fetch(path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payloadBody),
  });
  return res.json();
}
async function get(path: string) {
  const res = await fetch(path);
  return res.json();
}

export const api = {
  // onboarding (first profile call with no userId creates the user)
  submitProfile: (form: object) => post("/api/onboarding/profile", form), // -> { user } incl. user.id
  verify: (userId: string) => post("/api/onboarding/verify", { userId }),

  // full snapshot — the frontend's source of truth
  getUser: (userId: string) => get(`/api/user/${userId}`),

  // gameplay
  saveStreak: (userId: string) => post("/api/streak/save", { userId }),
  completeMission: (userId: string, missionKey: string) => post("/api/missions/complete", { userId, missionKey }),
  inviteFriend: (userId: string, friendName?: string) => post("/api/squad/invite", { userId, friendName }),
  completeSquad: (userId: string) => post("/api/squad/complete", { userId }),
  contributeCampus: (userId: string) => post("/api/campus/contribute", { userId }),
  redeemReward: (userId: string, rewardKey: string) => post("/api/rewards/redeem", { userId, rewardKey }),
  answerQuiz: (userId: string, questionId: number, answerIndex: number) =>
    post("/api/quiz/answer", { userId, questionId, answerIndex }),
  askCoach: (userId: string) => get(`/api/coach?userId=${encodeURIComponent(userId)}`),
};
