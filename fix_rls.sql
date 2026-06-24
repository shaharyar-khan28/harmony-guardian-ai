-- Comprehensive RLS Fix for CampusGuard Grievances
-- Run this in your Supabase SQL Editor

ALTER TABLE public.grievances ENABLE ROW LEVEL SECURITY;

-- 1. Drop existing policies to prevent conflicts
DROP POLICY IF EXISTS "Authenticated users can insert grievances" ON public.grievances;
DROP POLICY IF EXISTS "Users can view their own grievances" ON public.grievances;
DROP POLICY IF EXISTS "Faculty can update grievances" ON public.grievances;

-- 2. Create the most permissive INSERT policy for authenticated users
CREATE POLICY "Authenticated users can insert grievances" 
ON public.grievances 
FOR INSERT TO authenticated 
WITH CHECK (true);

-- 3. Create the most permissive SELECT policy for authenticated users
-- (If they just inserted it, they must be able to read it back, otherwise insert with .select() fails)
CREATE POLICY "Users can view their own grievances" 
ON public.grievances 
FOR SELECT TO authenticated 
USING (
  user_id = auth.uid() OR 
  EXISTS (
    SELECT 1 FROM public.user_roles 
    WHERE public.user_roles.user_id = auth.uid() 
    AND public.user_roles.role = 'faculty'
  )
);

-- 4. Create UPDATE policy for grievances
-- Allow users to update their own grievances (for feedback) and faculty to update all grievances
DROP POLICY IF EXISTS "Faculty can update grievances" ON public.grievances;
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
