-- COMPLETE NUKE OF ALL OLD POLICIES
-- Run this in your Supabase SQL Editor

-- 1. Completely disable RLS on grievances to guarantee it's not blocking anything
ALTER TABLE public.grievances DISABLE ROW LEVEL SECURITY;

-- 2. Drop all policies from the migration file just in case they are conflicting
DROP POLICY IF EXISTS "Students can view own grievances" ON public.grievances;
DROP POLICY IF EXISTS "Faculty can view department grievances" ON public.grievances;
DROP POLICY IF EXISTS "Students can create grievances" ON public.grievances;
DROP POLICY IF EXISTS "Students can update own grievances" ON public.grievances;
DROP POLICY IF EXISTS "Faculty can update department grievances" ON public.grievances;
DROP POLICY IF EXISTS "Authenticated users can insert grievances" ON public.grievances;
DROP POLICY IF EXISTS "Users can view their own grievances" ON public.grievances;
DROP POLICY IF EXISTS "Faculty can update grievances" ON public.grievances;

-- 3. Fix the missing user_roles trigger bug (which causes the roles to be missing)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  selected_role public.app_role;
BEGIN
  selected_role := COALESCE((new.raw_user_meta_data->>'role')::public.app_role, 'student'::public.app_role);

  INSERT INTO public.profiles (user_id, email, full_name, department)
  VALUES (
    new.id, 
    new.email, 
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'department'
  );

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, selected_role);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- 4. Storage Bucket Policies (Fixes the Upload error)
DROP POLICY IF EXISTS "Evidence upload access" ON storage.objects;
DROP POLICY IF EXISTS "Evidence update access" ON storage.objects;
DROP POLICY IF EXISTS "Evidence public access" ON storage.objects;

CREATE POLICY "Evidence public access" ON storage.objects FOR SELECT USING (bucket_id = 'evidence');
CREATE POLICY "Evidence upload access" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'evidence');
CREATE POLICY "Evidence update access" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'evidence');
