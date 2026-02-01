-- Debug script to check auth setup
-- Run this in Supabase SQL Editor

-- 1. Check if the trigger exists
SELECT
    tgname as trigger_name,
    tgenabled as enabled,
    pg_get_triggerdef(oid) as definition
FROM pg_trigger
WHERE tgname = 'on_auth_user_created';

-- 2. Check if the function exists
SELECT
    proname as function_name,
    prosrc as source_code
FROM pg_proc
WHERE proname = 'handle_new_user';

-- 3. Check if there are any users in auth.users (you need service role key for this)
-- SELECT id, email, created_at FROM auth.users ORDER BY created_at DESC LIMIT 5;

-- 4. Check if there are any profiles
SELECT id, email, name, role, created_at FROM profiles ORDER BY created_at DESC LIMIT 5;

-- 5. Check RLS policies on profiles
SELECT
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies
WHERE tablename = 'profiles';

-- 6. Test manual profile creation (to see if RLS is blocking)
-- Try to insert a test profile with a random UUID
DO $$
DECLARE
    test_id UUID := gen_random_uuid();
BEGIN
    INSERT INTO profiles (id, email, name, role)
    VALUES (test_id, 'test@example.com', 'Test User', 'content_lead');

    RAISE NOTICE 'Successfully inserted test profile with ID: %', test_id;

    -- Clean up
    DELETE FROM profiles WHERE id = test_id;
    RAISE NOTICE 'Cleaned up test profile';
EXCEPTION
    WHEN OTHERS THEN
        RAISE NOTICE 'Error inserting test profile: %', SQLERRM;
END $$;
