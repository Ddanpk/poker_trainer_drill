-- 1. Ensure the 'combos' column exists (in case it was missed)
ALTER TABLE ranges ADD COLUMN IF NOT EXISTS combos jsonb;

-- 2. Force Supabase (PostgREST) to refresh its schema cache
-- This is often required after adding columns if the API doesn't see them immediately.
NOTIFY pgrst, 'reload config';
