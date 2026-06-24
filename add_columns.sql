-- ========================================================
-- DATABASE SCHEMA MIGRATION: ADD COLUMNS FOR TIMELINE AND PERSISTENCE
-- ========================================================
-- Run this script in your Supabase SQL Editor to:
-- 1. Allow activity timeline filtering by department
-- 2. Prevent the AI percentage from being overwritten by manual priorities
-- ========================================================

-- 1. Add department column to audit_logs table (if it doesn't already exist)
ALTER TABLE public.audit_logs ADD COLUMN IF NOT EXISTS department TEXT;

-- 2. Add ai_priority column to grievances table (if it doesn't already exist)
ALTER TABLE public.grievances ADD COLUMN IF NOT EXISTS ai_priority TEXT;

-- 3. Force PostgREST API to refresh schema immediately
NOTIFY pgrst, 'reload schema';
