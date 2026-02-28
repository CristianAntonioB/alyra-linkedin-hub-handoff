// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Top Performer Service (Phase 5)
 *
 * Identifies top performing posts and generates repurpose suggestions.
 */

import { supabase } from '@/lib/supabase'
import type { PostWithAnalytics, RepurposeFormat, TopPerformerCriteria } from '@/lib/types'

const DEFAULT_REPURPOSE_ANGLES: Record<RepurposeFormat, string> = {
  carousel: 'Break down key points into visual slides with one insight per slide',
  video_script: 'Convert to a 60-second talking head script with hook, points, and CTA',
  thread: 'Expand each point into its own tweet for a Twitter/X thread',
  newsletter: 'Add context, examples, and deeper insights for email subscribers',
  blog: 'Expand with SEO-optimized sections, examples, and internal linking',
}

/**
 * Identify top performing posts based on analytics criteria
 */
export async function identifyTopPerformers(
  criteria: TopPerformerCriteria = {}
): Promise<PostWithAnalytics[]> {
  const {
    minImpressions = 500,
    minEngagementRate = 0.02,
    topPercentile = 20,
  } = criteria

  // Fetch posts with their analytics
  const { data: posts, error } = await supabase
    .from('posts')
    .select(`
      *,
      content_pillar:content_pillars(*),
      post_type:post_types(*),
      growth_loop:growth_loop_stages(*),
      owner:profiles!posts_owner_id_fkey(*),
      analytics:post_analytics(*)
    `)
    .eq('status', 'Posted')
    .not('linkedin_post_urn', 'is', null)

  if (error || !posts) {
    console.error('Failed to fetch posts for top performers:', error)
    return []
  }

  // Normalize analytics from Supabase join (may be array or object)
  const normalized = posts.map(post => ({
    ...post,
    analytics: Array.isArray(post.analytics) ? post.analytics[0] : post.analytics,
  }))

  // Filter posts that meet minimum criteria
  const qualifyingPosts = normalized.filter(post => {
    const analytics = post.analytics
    if (!analytics) return false

    return (
      analytics.impressions >= minImpressions &&
      (analytics.engagement_rate || 0) >= minEngagementRate
    )
  })

  // Sort by engagement rate (descending)
  qualifyingPosts.sort((a, b) => {
    const aRate = a.analytics?.engagement_rate || 0
    const bRate = b.analytics?.engagement_rate || 0
    return bRate - aRate
  })

  // Return top percentile
  const topCount = Math.ceil(qualifyingPosts.length * (topPercentile / 100))
  const topPosts = qualifyingPosts.slice(0, Math.max(topCount, 1))

  return topPosts as PostWithAnalytics[]
}

/**
 * Generate repurpose suggestions for a post
 */
export async function generateRepurposeSuggestions(
  postId: string,
  formats: RepurposeFormat[] = ['carousel', 'video_script', 'thread']
): Promise<void> {
  for (const format of formats) {
    // Check if suggestion already exists
    const { data: existing } = await supabase
      .from('repurpose_suggestions')
      .select('id')
      .eq('source_post_id', postId)
      .eq('suggested_format', format)
      .single()

    if (existing) continue

    // Create suggestion
    await supabase.from('repurpose_suggestions').insert({
      source_post_id: postId,
      suggested_format: format,
      suggested_angle: DEFAULT_REPURPOSE_ANGLES[format],
      status: 'pending',
    })
  }
}

/**
 * Auto-generate suggestions for all top performers that don't have them yet
 */
export async function autoGenerateSuggestionsForTopPerformers(): Promise<number> {
  const topPerformers = await identifyTopPerformers()
  let generated = 0

  for (const post of topPerformers) {
    // Check existing suggestions for this post
    const { data: existing } = await supabase
      .from('repurpose_suggestions')
      .select('suggested_format')
      .eq('source_post_id', post.id)

    const existingFormats = new Set(existing?.map(e => e.suggested_format) || [])

    // Generate for formats that don't exist
    const missingFormats = (['carousel', 'video_script', 'thread'] as RepurposeFormat[]).filter(
      f => !existingFormats.has(f)
    )

    if (missingFormats.length > 0) {
      await generateRepurposeSuggestions(post.id, missingFormats)
      generated += missingFormats.length
    }
  }

  return generated
}
