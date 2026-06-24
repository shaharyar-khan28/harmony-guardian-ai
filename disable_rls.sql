-- Temporary diagnostic script to see if RLS is the sole cause of the error
-- Run this in your Supabase SQL Editor

ALTER TABLE public.grievances DISABLE ROW LEVEL SECURITY;
