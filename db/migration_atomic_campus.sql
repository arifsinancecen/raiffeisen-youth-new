-- Run this ONCE in the Supabase SQL editor if you already created the tables
-- (running the full schema.sql again would DROP your data). Safe to re-run.
create or replace function increment_campus_xp(p_campus_id uuid, p_amount int)
returns void language sql as $$
  update campuses set xp = xp + p_amount where id = p_campus_id;
$$;
