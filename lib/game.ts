// Pure game logic: levels, reward amounts, quiz, coach messages.
// No database access here — easy to read and reuse.

// XP needed to reach each level (index 0 = level 1 boundary)
const LEVEL_THRESHOLDS = [0, 100, 250, 450, 700, 1000, 1400, 1900, 2500];
export const levelForXp = (xp: number) =>
  LEVEL_THRESHOLDS.filter((t) => xp >= t).length;

// Central reward table so the numbers live in one place.
export const REWARDS = {
  profile:    { xp: 50,  sparks: 5  },
  verify:     { xp: 150, sparks: 10 },
  streakSave: { xp: 25,  sparks: 5, amount: 0.5, campusXp: 25 },
  invite:     { xp: 20, progress: 12 },
  squadDone:  { xp: 50,  sparks: 15 },
  contribute: { xp: 10,  campusXp: 50 },
  quiz:       { xp: 15,  sparks: 3  },
};

// Daily quiz lives in code (not in the DB schema).
export const QUIZ = [
  { id: 0, correct: 0, why: "Small, consistent saving beats waiting for a 'perfect' moment." },
  { id: 1, correct: 0, why: "A PIN is never needed to receive money — sharing any of it is a scam." },
  { id: 2, correct: 0, why: "Small recurring wants add up fast — trimming one funds your streak." },
];

// Pick a scripted coach line based on the user's current state.
export function coachMessage(ctx: {
  firstName: string; streakDays: number; openMissions: number;
  squadHasEmptySlot: boolean; campusRank: number; sparks: number;
}): string {
  const name = ctx.firstName || "friend";
  if (ctx.streakDays === 0)
    return `Hey ${name}! Save €0.50 today to start your Money Streak.`;
  if (ctx.openMissions > 0)
    return `${name}, you have ${ctx.openMissions} mission(s) left today — quick XP is waiting.`;
  if (ctx.squadHasEmptySlot)
    return `Invite one friend to your squad, ${name}, to unlock a shared reward.`;
  if (ctx.campusRank > 1)
    return `Your campus is #${ctx.campusRank}. Contribute XP to help it climb!`;
  if (ctx.sparks >= 20)
    return `Nice work ${name}! You have enough Sparks to redeem a reward.`;
  return `Great pace, ${name}. Keep your streak alive and you'll level up soon.`;
}
