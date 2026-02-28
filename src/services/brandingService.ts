// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { supabase } from '@/lib/supabase'
import type { BrandingConfig, FeatureHighlight } from '@/lib/types'

const BUCKET = 'branding'

/**
 * Fetch the singleton branding config row.
 * Works pre-auth (login page) via the anon key + public SELECT policy.
 */
export async function getBrandingConfig(): Promise<BrandingConfig | null> {
  const { data, error } = await supabase
    .from('branding_config')
    .select('*')
    .limit(1)
    .maybeSingle()

  if (error) {
    console.error('Failed to fetch branding config:', error.message)
    return null
  }
  return data as BrandingConfig | null
}

/**
 * Save branding config (upsert singleton).
 * Only callable by admin/founder (enforced by RLS).
 */
export async function saveBrandingConfig(
  userId: string,
  config: {
    app_name: string
    tagline: string
    footer_text: string
    logo_url?: string | null
    welcome_heading: string
    welcome_subtitle: string
    feature_highlights: FeatureHighlight[]
    gradient_start: string
    gradient_end: string
    accent_color: string
  }
): Promise<boolean> {
  const existing = await getBrandingConfig()

  if (existing) {
    const { error } = await supabase
      .from('branding_config')
      .update({
        app_name: config.app_name,
        tagline: config.tagline,
        footer_text: config.footer_text,
        logo_url: config.logo_url !== undefined ? config.logo_url : existing.logo_url,
        welcome_heading: config.welcome_heading,
        welcome_subtitle: config.welcome_subtitle,
        feature_highlights: config.feature_highlights,
        gradient_start: config.gradient_start,
        gradient_end: config.gradient_end,
        accent_color: config.accent_color,
        updated_by: userId,
        updated_at: new Date().toISOString(),
      })
      .eq('id', existing.id)

    if (error) {
      console.error('Failed to update branding config:', error.message)
      return false
    }
  } else {
    const { error } = await supabase
      .from('branding_config')
      .insert({
        app_name: config.app_name,
        tagline: config.tagline,
        footer_text: config.footer_text,
        logo_url: config.logo_url ?? null,
        welcome_heading: config.welcome_heading,
        welcome_subtitle: config.welcome_subtitle,
        feature_highlights: config.feature_highlights,
        gradient_start: config.gradient_start,
        gradient_end: config.gradient_end,
        accent_color: config.accent_color,
        updated_by: userId,
      })

    if (error) {
      console.error('Failed to insert branding config:', error.message)
      return false
    }
  }

  return true
}

/**
 * Upload a logo image to the branding storage bucket.
 * Returns the public URL with a cache-buster.
 */
export async function uploadBrandingLogo(file: Blob): Promise<string> {
  const filePath = 'logo.jpg'

  const { error: uploadError } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file, {
      upsert: true,
      contentType: 'image/jpeg',
    })

  if (uploadError) throw uploadError

  const { data: urlData } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(filePath)

  return `${urlData.publicUrl}?t=${Date.now()}`
}

/**
 * Delete the logo from storage.
 */
export async function deleteBrandingLogo(): Promise<void> {
  const { error } = await supabase.storage
    .from(BUCKET)
    .remove(['logo.jpg'])

  if (error) {
    console.error('Failed to delete branding logo:', error)
  }
}
