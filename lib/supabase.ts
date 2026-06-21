// Server-side Supabase client. Uses the SERVICE ROLE key, which bypasses
// Row Level Security — only safe because these routes run on the server.
// Never import this into client components.
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;

export const supabase = createClient(url, serviceKey, {
  auth: { persistSession: false },
});
