// Database helpers + response helpers shared by all routes.
import { NextResponse } from "next/server";
import { supabase } from "./supabase";
import { levelForXp } from "./game";
import type { User, UserView } from "./types";

// ---- response helpers : clean, consistent JSON ----
export const ok = (data: object = {}) => NextResponse.json({ ok: true, ...data });
export const fail = (error: string, status = 400) =>
  NextResponse.json({ ok: false, error }, { status });

// A typed error we can throw anywhere and map to a status code.
export class ApiError extends Error {
  status: number;
  constructor(message: string, status = 400) { super(message); this.status = status; }
}

// Wrap a route body so thrown ApiErrors become clean JSON automatically.
export async function handle(fn: () => Promise<NextResponse>) {
  try { return await fn(); }
  catch (e) {
    if (e instanceof ApiError) return fail(e.message, e.status);
    console.error(e);
    return fail("Something went wrong", 500);
  }
}

// Coerce numeric fields to numbers and attach computed level.
export function toUserView(u: User): UserView {
  return {
    ...u,
    balance: Number(u.balance),
    savings: Number(u.savings),
    level: levelForXp(u.xp),
  };
}

// Fetch a user or throw a 404.
export async function getUser(id: string): Promise<User> {
  const { data, error } = await supabase.from("users").select("*").eq("id", id).single();
  if (error || !data) throw new ApiError("User not found", 404);
  return data as User;
}

// Read-modify-write the user's counters. Simple and clear for a demo
// (a single user clicking sequentially never races).
export interface StatDelta {
  xp?: number; sparks?: number; balance?: number; savings?: number;
  streak?: number; onboarding_step?: number;
}
export async function applyStats(id: string, d: StatDelta): Promise<User> {
  const u = await getUser(id);
  const update: Record<string, number> = {
    xp: u.xp + (d.xp ?? 0),
    sparks: u.sparks + (d.sparks ?? 0),
    balance: Number((Number(u.balance) + (d.balance ?? 0)).toFixed(2)),
    savings: Number((Number(u.savings) + (d.savings ?? 0)).toFixed(2)),
    streak_days: u.streak_days + (d.streak ?? 0),
  };
  if (d.onboarding_step !== undefined) update.onboarding_step = d.onboarding_step;

  const { data, error } = await supabase
    .from("users").update(update).eq("id", id).select("*").single();
  if (error || !data) throw new ApiError(error?.message ?? "Update failed", 500);
  return data as User;
}

// Atomically add XP to a campus total (the shared Campus League).
// Uses a SQL function (single UPDATE) so simultaneous users can't cause
// lost updates — this is the only row multiple users write to at once.
export async function addCampusXp(campusId: string | null, amount: number) {
  if (!campusId || !amount) return;
  await supabase.rpc("increment_campus_xp", { p_campus_id: campusId, p_amount: amount });
}

// Append a row to the event log.
export async function logEvent(userId: string, type: string, payload: object = {}) {
  await supabase.from("events").insert({ user_id: userId, type, payload });
}

// Resolve a university name to a campus id (null if unknown / "Other").
export async function resolveCampusId(university: string | null): Promise<string | null> {
  if (!university) return null;
  const { data } = await supabase.from("campuses").select("id").eq("name", university).single();
  return data?.id ?? null;
}

// Read JSON body safely.
export async function body<T = Record<string, unknown>>(req: Request): Promise<T> {
  try { return (await req.json()) as T; }
  catch { throw new ApiError("Invalid JSON body", 400); }
}

// Most routes need a userId in the body.
export async function requireUserId(req: Request): Promise<{ userId: string; data: Record<string, unknown> }> {
  const data = await body<Record<string, unknown>>(req);
  const userId = data.userId as string;
  if (!userId) throw new ApiError("Missing userId", 400);
  return { userId, data };
}
