// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * LinkedIn App Configuration Service
 *
 * CRUD operations for the linkedin_app_config table, which stores
 * LinkedIn Developer App credentials (Client ID, Client Secret, Redirect URI).
 * Admin/founder only for full access; all authenticated users can fetch
 * public config (client_id + redirect_uri) via an RPC function.
 */

import { supabase } from '@/lib/supabase'

export interface LinkedInAppConfig {
  id: string
  client_id: string
  client_secret_encrypted: string
  redirect_uri: string
  configured_by: string | null
  created_at: string
  updated_at: string
}

export interface LinkedInPublicConfig {
  client_id: string
  redirect_uri: string
}

/**
 * Fetch the full LinkedIn app config (admin/founder only via RLS).
 */
export async function getLinkedInAppConfig(): Promise<LinkedInAppConfig | null> {
  const { data, error } = await supabase
    .from('linkedin_app_config')
    .select('*')
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('Failed to fetch LinkedIn app config:', error.message)
    return null
  }

  return data as LinkedInAppConfig | null
}

/**
 * Fetch public config (client_id + redirect_uri) via SECURITY DEFINER function.
 * Any authenticated user can call this.
 */
export async function getLinkedInPublicConfig(): Promise<LinkedInPublicConfig | null> {
  const { data, error } = await supabase.rpc('get_linkedin_public_config')

  if (error) {
    console.error('Failed to fetch LinkedIn public config:', error.message)
    return null
  }

  if (!data || (Array.isArray(data) && data.length === 0)) {
    return null
  }

  const row = Array.isArray(data) ? data[0] : data
  return row as LinkedInPublicConfig
}

/**
 * Save (upsert) LinkedIn app config. Admin/founder only.
 */
export async function saveLinkedInAppConfig(
  config: {
    client_id: string
    client_secret_encrypted: string
    redirect_uri: string
    configured_by: string
  }
): Promise<boolean> {
  // Check if config already exists
  const existing = await getLinkedInAppConfig()

  if (existing) {
    // Update — only send client_secret if it was changed (not empty)
    const updateData: Record<string, unknown> = {
      client_id: config.client_id,
      redirect_uri: config.redirect_uri,
      configured_by: config.configured_by,
      updated_at: new Date().toISOString(),
    }

    // Only update secret if a new one was provided
    if (config.client_secret_encrypted) {
      updateData.client_secret_encrypted = config.client_secret_encrypted
    }

    const { error } = await supabase
      .from('linkedin_app_config')
      .update(updateData)
      .eq('id', existing.id)

    if (error) {
      console.error('Failed to update LinkedIn app config:', error.message)
      return false
    }
  } else {
    // Insert
    const { error } = await supabase
      .from('linkedin_app_config')
      .insert({
        client_id: config.client_id,
        client_secret_encrypted: config.client_secret_encrypted,
        redirect_uri: config.redirect_uri,
        configured_by: config.configured_by,
      })

    if (error) {
      console.error('Failed to insert LinkedIn app config:', error.message)
      return false
    }
  }

  return true
}
