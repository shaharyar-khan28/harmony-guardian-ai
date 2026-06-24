-- UPDATE: Ensure the new user trigger also captures the 'department' metadata for Faculty/Admin signups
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

  -- Include 'department' in the profiles table insert from raw_user_meta_data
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
$$ LANGUAGE plpgsql SECURITY DEFINER;
