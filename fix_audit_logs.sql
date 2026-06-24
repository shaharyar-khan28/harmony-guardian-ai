-- Fix for Audit Logs silently failing to save/load
ALTER TABLE public.audit_logs DISABLE ROW LEVEL SECURITY;

-- Alternatively, if you want to keep RLS enabled but allow all:
-- CREATE POLICY "Enable read access for all users" ON public.audit_logs FOR SELECT USING (true);
-- CREATE POLICY "Enable insert access for all users" ON public.audit_logs FOR INSERT WITH CHECK (true);
