-- ==========================================
-- COMPLETE CAMPUSGUARD DATABASE GENERATOR
-- ==========================================
-- Instructions:
-- 1. Open your Supabase Dashboard
-- 2. Go to the "SQL Editor" on the left menu
-- 3. Click "New Query"
-- 4. Paste ALL of this code into the editor and click "Run"

-- 1. Create custom types
DO $$ BEGIN
    CREATE TYPE public.app_role AS ENUM ('student', 'faculty');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 2. Create GRIEVANCES table
CREATE TABLE IF NOT EXISTS public.grievances (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    complaint_id TEXT UNIQUE NOT NULL,
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    department TEXT NOT NULL,
    status TEXT DEFAULT 'pending' NOT NULL,
    priority TEXT DEFAULT 'medium' NOT NULL,
    is_anonymous BOOLEAN DEFAULT false,
    location TEXT,
    sent_to TEXT DEFAULT 'all',
    evidence_urls TEXT[] DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 3. Create PROFILES table
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    full_name TEXT,
    email TEXT,
    college_id TEXT,
    student_id TEXT,
    department TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- 4. Create USER_ROLES table
CREATE TABLE IF NOT EXISTS public.user_roles (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID REFERENCES auth.users(id) NOT NULL,
    role public.app_role DEFAULT 'student' NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL,
    UNIQUE(user_id)
);

-- 5. Set up Row Level Security (RLS)
ALTER TABLE public.grievances ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- 6. Policies for Grievances
DROP POLICY IF EXISTS "Authenticated users can insert grievances" ON public.grievances;
CREATE POLICY "Authenticated users can insert grievances" ON public.grievances 
FOR INSERT TO authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "Users can view their own grievances" ON public.grievances;
CREATE POLICY "Users can view their own grievances" ON public.grievances 
FOR SELECT TO authenticated USING (auth.uid() = user_id OR (SELECT role FROM user_roles WHERE user_id = auth.uid()) = 'faculty');

DROP POLICY IF EXISTS "Faculty can update grievances" ON public.grievances;
DROP POLICY IF EXISTS "Users can update grievances" ON public.grievances;
CREATE POLICY "Users can update grievances" ON public.grievances 
FOR UPDATE TO authenticated USING (auth.uid() = user_id OR (SELECT role FROM user_roles WHERE user_id = auth.uid()) = 'faculty');

-- 7. Policies for Profiles
DROP POLICY IF EXISTS "Users can manage their own profile" ON public.profiles;
CREATE POLICY "Users can manage their own profile" ON public.profiles 
FOR ALL TO authenticated USING (auth.uid() = user_id);

-- 8. Policies for Roles
DROP POLICY IF EXISTS "System roles are viewable by auth users" ON public.user_roles;
CREATE POLICY "System roles are viewable by auth users" ON public.user_roles 
FOR SELECT TO authenticated USING (true);

-- 9. Storage Bucket for Evidence
INSERT INTO storage.buckets (id, name, public) VALUES ('evidence', 'evidence', true) ON CONFLICT (id) DO NOTHING;
DROP POLICY IF EXISTS "Evidence public access" ON storage.objects;
CREATE POLICY "Evidence public access" ON storage.objects FOR SELECT USING (bucket_id = 'evidence');
DROP POLICY IF EXISTS "Evidence upload access" ON storage.objects;
CREATE POLICY "Evidence upload access" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'evidence');

-- 10. Automatic Profile and Role Trigger
-- This creates a role and profile automatically based on the user's choice during Sign Up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  selected_role public.app_role;
BEGIN
  -- Read the role from metadata, default to 'student'
  selected_role := (new.raw_user_meta_data->>'role')::public.app_role;
  IF selected_role IS NULL THEN
    selected_role := 'student';
  END IF;

  INSERT INTO public.profiles (user_id, email, full_name, department)
  VALUES (new.id, new.email, new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'department');

  INSERT INTO public.user_roles (user_id, role)
  VALUES (new.id, selected_role);

  RETURN new;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();
