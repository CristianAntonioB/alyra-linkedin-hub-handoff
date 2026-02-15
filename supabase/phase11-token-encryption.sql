-- ============================================================================
-- LEGACY STANDALONE SQL SCRIPT (REFERENCE)
-- Canonical migration history is maintained in supabase/migrations/.
-- Do not apply this file to new environments unless performing manual recovery.
-- ============================================================================

-- ============================================================================
-- Phase 11: Token Encryption for LinkedIn Connections
-- Run AFTER phase11-security-patches.sql
--
-- IMPORTANT: This migration requires pgsodium extension which is available
-- in Supabase. Before running, ensure pgsodium is enabled in your project.
-- ============================================================================

-- ============================================================================
-- 1. ENABLE PGSODIUM EXTENSION
-- ============================================================================

-- pgsodium provides cryptographic functions for encryption
-- Note: On Supabase, this is managed via the dashboard. This CREATE EXTENSION
-- may fail if it's already enabled or if you need to enable it via dashboard first.
CREATE EXTENSION IF NOT EXISTS pgsodium WITH SCHEMA pgsodium;

-- ============================================================================
-- 2. ADD ENCRYPTED COLUMNS TO linkedin_connections
-- ============================================================================

-- Add new columns for encrypted tokens
-- The original plaintext columns will be kept until migration is verified
-- Note: nonce is now embedded in the encrypted data, so no separate column needed
ALTER TABLE public.linkedin_connections
  ADD COLUMN IF NOT EXISTS access_token_encrypted BYTEA,
  ADD COLUMN IF NOT EXISTS refresh_token_encrypted BYTEA;

-- ============================================================================
-- 3. CREATE ENCRYPTION KEY (using Supabase Vault)
-- ============================================================================

-- On Supabase, keys are managed through the Vault API
-- Use vault.create_secret() to store sensitive data securely

-- Create a secret in the vault for token encryption
-- This uses Supabase's built-in Vault which is the recommended approach
SELECT vault.create_secret(
  encode(pgsodium.crypto_secretbox_keygen(), 'base64'),
  'linkedin_tokens_encryption_key',
  'Encryption key for LinkedIn OAuth tokens'
) WHERE NOT EXISTS (
  SELECT 1 FROM vault.secrets WHERE name = 'linkedin_tokens_encryption_key'
);

-- ============================================================================
-- 4. ENCRYPTION/DECRYPTION FUNCTIONS
-- ============================================================================

-- Encrypt a token using the vault secret
CREATE OR REPLACE FUNCTION public.encrypt_token(plaintext TEXT)
RETURNS BYTEA
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pgsodium, vault
AS $$
DECLARE
  encryption_key BYTEA;
  nonce BYTEA;
  encrypted BYTEA;
BEGIN
  -- Get the encryption key from vault
  SELECT decode(decrypted_secret, 'base64') INTO encryption_key
  FROM vault.decrypted_secrets
  WHERE name = 'linkedin_tokens_encryption_key'
  LIMIT 1;

  IF encryption_key IS NULL THEN
    RAISE EXCEPTION 'Encryption key not found in vault. Please run the key creation step first.';
  END IF;

  -- Generate a random nonce (24 bytes for secretbox)
  nonce := pgsodium.crypto_secretbox_noncegen();

  -- Encrypt the token using secretbox
  encrypted := pgsodium.crypto_secretbox(
    convert_to(plaintext, 'UTF8'),
    nonce,
    encryption_key
  );

  -- Return nonce prepended to ciphertext (nonce is needed for decryption)
  RETURN nonce || encrypted;
END;
$$;

-- Decrypt a token using the vault secret
CREATE OR REPLACE FUNCTION public.decrypt_token(encrypted_data BYTEA)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pgsodium, vault
AS $$
DECLARE
  encryption_key BYTEA;
  nonce BYTEA;
  ciphertext BYTEA;
  decrypted BYTEA;
BEGIN
  -- Get the encryption key from vault
  SELECT decode(decrypted_secret, 'base64') INTO encryption_key
  FROM vault.decrypted_secrets
  WHERE name = 'linkedin_tokens_encryption_key'
  LIMIT 1;

  IF encryption_key IS NULL THEN
    RAISE EXCEPTION 'Encryption key not found in vault';
  END IF;

  -- Extract nonce (first 24 bytes) and ciphertext (rest)
  nonce := substring(encrypted_data from 1 for 24);
  ciphertext := substring(encrypted_data from 25);

  -- Decrypt the token
  decrypted := pgsodium.crypto_secretbox_open(
    ciphertext,
    nonce,
    encryption_key
  );

  RETURN convert_from(decrypted, 'UTF8');
END;
$$;

-- ============================================================================
-- 5. RESTRICT FUNCTION ACCESS
-- ============================================================================

-- Only service_role should be able to encrypt/decrypt tokens
REVOKE ALL ON FUNCTION public.encrypt_token(TEXT) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.decrypt_token(BYTEA) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.encrypt_token(TEXT) TO service_role;
GRANT EXECUTE ON FUNCTION public.decrypt_token(BYTEA) TO service_role;

-- ============================================================================
-- 6. MIGRATION FUNCTION: Encrypt existing plaintext tokens
-- ============================================================================

-- This function migrates existing plaintext tokens to encrypted format
CREATE OR REPLACE FUNCTION public.migrate_tokens_to_encrypted()
RETURNS TABLE (migrated_count INTEGER, skipped_count INTEGER)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pgsodium, vault
AS $$
DECLARE
  conn RECORD;
  count_migrated INTEGER := 0;
  count_skipped INTEGER := 0;
BEGIN
  FOR conn IN
    SELECT id, access_token, refresh_token
    FROM linkedin_connections
    WHERE access_token IS NOT NULL
      AND access_token_encrypted IS NULL
  LOOP
    BEGIN
      -- Encrypt and update (nonce is now embedded in the encrypted data)
      UPDATE linkedin_connections
      SET
        access_token_encrypted = encrypt_token(conn.access_token),
        refresh_token_encrypted = CASE
          WHEN conn.refresh_token IS NOT NULL THEN encrypt_token(conn.refresh_token)
          ELSE NULL
        END,
        -- Clear plaintext tokens after encryption
        access_token = NULL,
        refresh_token = NULL
      WHERE id = conn.id;

      count_migrated := count_migrated + 1;
    EXCEPTION WHEN OTHERS THEN
      -- Log error but continue with other records
      RAISE WARNING 'Failed to migrate token for connection %: %', conn.id, SQLERRM;
      count_skipped := count_skipped + 1;
    END;
  END LOOP;

  RETURN QUERY SELECT count_migrated, count_skipped;
END;
$$;

-- Restrict migration function access
REVOKE ALL ON FUNCTION public.migrate_tokens_to_encrypted FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.migrate_tokens_to_encrypted TO service_role;

-- ============================================================================
-- 7. HELPER: Get decrypted access token for Edge Functions
-- ============================================================================

-- This function is called by Edge Functions to get the decrypted token
CREATE OR REPLACE FUNCTION public.get_linkedin_access_token(connection_id UUID)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pgsodium, vault
AS $$
DECLARE
  conn RECORD;
BEGIN
  SELECT access_token, access_token_encrypted
  INTO conn
  FROM linkedin_connections
  WHERE id = connection_id;

  IF NOT FOUND THEN
    RETURN NULL;
  END IF;

  -- If we have encrypted token, decrypt it
  IF conn.access_token_encrypted IS NOT NULL THEN
    RETURN decrypt_token(conn.access_token_encrypted);
  END IF;

  -- Fall back to plaintext (for unmigrated tokens)
  RETURN conn.access_token;
END;
$$;

-- Restrict access
REVOKE ALL ON FUNCTION public.get_linkedin_access_token FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.get_linkedin_access_token TO service_role;

-- ============================================================================
-- USAGE NOTES:
-- ============================================================================
--
-- 1. After running this migration, run the migration function:
--    SELECT * FROM migrate_tokens_to_encrypted();
--
-- 2. Update Edge Functions to use get_linkedin_access_token() instead of
--    reading access_token directly from the table.
--
-- 3. Once verified, you can make the plaintext columns nullable or drop them:
--    ALTER TABLE linkedin_connections ALTER COLUMN access_token DROP NOT NULL;
--
-- 4. For new connections, the Edge Function should encrypt tokens before storing.
--
-- ============================================================================
