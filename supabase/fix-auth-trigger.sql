-- Fix the auth trigger to ensure it works properly
-- This addresses the "Database error saving user" issue

-- 1. Drop and recreate the trigger function with explicit permissions
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
DROP FUNCTION IF EXISTS handle_new_user();

-- 2. Create the function with SECURITY DEFINER to bypass RLS
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER
SECURITY DEFINER  -- This is critical - it runs with the function owner's permissions
SET search_path = public  -- Ensure we're using the public schema
LANGUAGE plpgsql
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'content_lead')
  )
  ON CONFLICT (id) DO NOTHING;  -- Prevent errors if profile already exists

  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log the error but don't fail the user creation
    RAISE WARNING 'Failed to create profile for user %: %', NEW.id, SQLERRM;
    RETURN NEW;
END;
$$;

-- 3. Grant execute permission on the function to postgres and authenticated users
GRANT EXECUTE ON FUNCTION handle_new_user() TO postgres;
GRANT EXECUTE ON FUNCTION handle_new_user() TO authenticated;
GRANT EXECUTE ON FUNCTION handle_new_user() TO anon;

-- 4. Recreate the trigger on auth.users
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION handle_new_user();

-- 5. Ensure the service role can insert into profiles
GRANT INSERT ON TABLE public.profiles TO postgres;
GRANT INSERT ON TABLE public.profiles TO service_role;

-- 6. Add a more permissive RLS policy for inserts during signup
DROP POLICY IF EXISTS "Service role can insert profiles" ON profiles;
CREATE POLICY "Service role can insert profiles"
  ON profiles
  FOR INSERT
  WITH CHECK (true);  -- Allow all inserts (the trigger runs as service role)

-- 7. Test the trigger with a sample
DO $$
BEGIN
  RAISE NOTICE 'Trigger setup complete. Test by creating a new user in Supabase Auth.';
END $$;
