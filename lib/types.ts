// Shared TypeScript types for DB rows and API responses.

export interface User {
  id: string;
  full_name: string | null;
  email: string | null;
  phone: string | null;
  dob: string | null;
  university: string | null;
  campus_id: string | null;
  city: string | null;
  address: string | null;
  mock_id: string | null;
  onboarding_step: number;
  xp: number;
  sparks: number;
  balance: number;
  savings: number;
  streak_days: number;
  squad_id: string | null;
  created_at: string;
}

export interface Campus { id: string; name: string; xp: number }
export interface Squad { id: string; name: string; goal: number; progress: number; quest_done: boolean }
export interface SquadMember { id: string; squad_id: string; name: string; is_user: boolean }
export interface Mission { id: string; key: string; title: string; xp: number; sparks: number }
export interface Reward { id: string; key: string; name: string; tag: string | null; cost: number }

// What the frontend receives. balance/savings are coerced to numbers
// and `level` is computed from xp.
export interface UserView extends Omit<User, "balance" | "savings"> {
  balance: number;
  savings: number;
  level: number;
}

// Standard envelope for every endpoint
export type ApiResponse<T = unknown> =
  | ({ ok: true } & T)
  | { ok: false; error: string };
