-- COMPLETE SUPABASE FIX SCRIPT
-- Run this in your Supabase SQL Editor

-- 1. Fix Storage Bucket Policies (This fixes the "Upload Failed" error)
DROP POLICY IF EXISTS "Evidence upload access" ON storage.objects;
DROP POLICY IF EXISTS "Evidence update access" ON storage.objects;
DROP POLICY IF EXISTS "Evidence public access" ON storage.objects;

CREATE POLICY "Evidence public access" ON storage.objects FOR SELECT USING (bucket_id = 'evidence');
CREATE POLICY "Evidence upload access" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'evidence');
CREATE POLICY "Evidence update access" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'evidence');

-- 2. Fix Grievances Table Policies (This fixes the "Submission Error")
ALTER TABLE public.grievances ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Authenticated users can insert grievances" ON public.grievances;
DROP POLICY IF EXISTS "Users can view their own grievances" ON public.grievances;
DROP POLICY IF EXISTS "Faculty can update grievances" ON public.grievances;
DROP POLICY IF EXISTS "allow_all" ON public.grievances;

-- Allow any logged in user to insert
CREATE POLICY "Authenticated users can insert grievances" 
ON public.grievances 
FOR INSERT TO authenticated 
WITH CHECK (true);

-- Allow any logged in user to select (this ensures the .select() after insert works)
CREATE POLICY "Users can view their own grievances" 
ON public.grievances 
FOR SELECT TO authenticated 
USING (true);

-- Allow users to update their own grievances (for feedback) and faculty to update all grievances
DROP POLICY IF EXISTS "Faculty can update grievances" ON public.grievances;
DROP POLICY IF EXISTS "Users can update grievances" ON public.grievances;
CREATE POLICY "Users can update grievances" 
ON public.grievances 
FOR UPDATE TO authenticated 
USING (
  user_id = auth.uid() OR
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE public.user_roles.user_id = auth.uid() 
    AND public.user_roles.role = 'faculty'
  )
);
