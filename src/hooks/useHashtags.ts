// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Hashtag Detection & Suggestions Hook (Phase 5)
 *
 * Features:
 * - Extract hashtags from content using regex
 * - Display count of hashtags used
 * - Suggest popular hashtags based on past posts
 * - Click to insert suggestion
 */

import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import { useAIConfig } from '@/hooks/useAI'
import { generateHashtagSuggestions } from '@/services/ai/aiService'

// LinkedIn recommends 3-5 hashtags per post
const LINKEDIN_RECOMMENDED_MIN = 3
const LINKEDIN_RECOMMENDED_MAX = 5

// Hashtag regex pattern: matches #word including underscores and numbers
const HASHTAG_REGEX = /#([a-zA-Z][a-zA-Z0-9_]*)/g

export interface HashtagStats {
  tag: string
  count: number
  lastUsed: string | null
}

export interface HashtagAnalysis {
  hashtags: string[]
  count: number
  isWithinRecommended: boolean
  isBelowRecommended: boolean
  isAboveRecommended: boolean
  recommendedMin: number
  recommendedMax: number
}

/**
 * Extract hashtags from text content
 */
export function extractHashtags(content: string): string[] {
  const matches = content.match(HASHTAG_REGEX)
  if (!matches) return []

  // Remove the # prefix and deduplicate (case-insensitive)
  const seen = new Set<string>()
  const hashtags: string[] = []

  for (const match of matches) {
    const tag = match.slice(1).toLowerCase()
    if (!seen.has(tag)) {
      seen.add(tag)
      hashtags.push(tag)
    }
  }

  return hashtags
}

/**
 * Analyze hashtags in content
 */
export function analyzeHashtags(content: string): HashtagAnalysis {
  const hashtags = extractHashtags(content)
  const count = hashtags.length

  return {
    hashtags,
    count,
    isWithinRecommended: count >= LINKEDIN_RECOMMENDED_MIN && count <= LINKEDIN_RECOMMENDED_MAX,
    isBelowRecommended: count < LINKEDIN_RECOMMENDED_MIN,
    isAboveRecommended: count > LINKEDIN_RECOMMENDED_MAX,
    recommendedMin: LINKEDIN_RECOMMENDED_MIN,
    recommendedMax: LINKEDIN_RECOMMENDED_MAX,
  }
}

/**
 * Hook to analyze hashtags in current content
 */
export function useHashtagAnalysis(content: string): HashtagAnalysis {
  return useMemo(() => analyzeHashtags(content), [content])
}

/**
 * Hook to fetch popular hashtags from past posts
 */
export function usePopularHashtags(limit = 20) {
  const [hashtags, setHashtags] = useState<HashtagStats[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPopularHashtags = useCallback(async () => {
    setLoading(true)
    setError(null)

    try {
      // Fetch all posts with content to analyze hashtags
      const { data: posts, error: fetchError } = await supabase
        .from('posts')
        .select('content_body, hook, posted_at, created_at')
        .or('content_body.neq.null,hook.neq.null')
        .order('created_at', { ascending: false })
        .limit(500)

      if (fetchError) throw fetchError

      // Count hashtag occurrences across all posts
      const hashtagCounts = new Map<string, { count: number; lastUsed: string | null }>()

      for (const post of posts || []) {
        const content = `${post.hook || ''} ${post.content_body || ''}`
        const tags = extractHashtags(content)
        const postDate = post.posted_at || post.created_at

        for (const tag of tags) {
          const existing = hashtagCounts.get(tag)
          if (existing) {
            existing.count++
            // Update lastUsed if this post is more recent
            if (postDate && (!existing.lastUsed || postDate > existing.lastUsed)) {
              existing.lastUsed = postDate
            }
          } else {
            hashtagCounts.set(tag, { count: 1, lastUsed: postDate })
          }
        }
      }

      // Convert to array and sort by count
      const sortedHashtags: HashtagStats[] = Array.from(hashtagCounts.entries())
        .map(([tag, stats]) => ({ tag, count: stats.count, lastUsed: stats.lastUsed }))
        .sort((a, b) => b.count - a.count)
        .slice(0, limit)

      setHashtags(sortedHashtags)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to fetch hashtags'
      setError(message)
    } finally {
      setLoading(false)
    }
  }, [limit])

  useEffect(() => {
    fetchPopularHashtags()
  }, [fetchPopularHashtags])

  return {
    hashtags,
    loading,
    error,
    refetch: fetchPopularHashtags,
  }
}

/**
 * Hook to get hashtag suggestions (popular tags not already in content)
 */
export function useHashtagSuggestions(content: string, maxSuggestions = 10) {
  const { hashtags: popularHashtags, loading, error, refetch } = usePopularHashtags(50)
  const currentHashtags = useMemo(() => extractHashtags(content), [content])

  const suggestions = useMemo(() => {
    const currentSet = new Set(currentHashtags.map(t => t.toLowerCase()))

    return popularHashtags
      .filter(h => !currentSet.has(h.tag.toLowerCase()))
      .slice(0, maxSuggestions)
  }, [popularHashtags, currentHashtags, maxSuggestions])

  return {
    suggestions,
    currentHashtags,
    loading,
    error,
    refetch,
  }
}

/**
 * Format hashtag for insertion (adds # prefix if needed)
 */
export function formatHashtagForInsertion(tag: string): string {
  const cleanTag = tag.startsWith('#') ? tag.slice(1) : tag
  return `#${cleanTag}`
}

/**
 * Smartly append hashtags to post content.
 *
 * - Empty content → just the hashtag string
 * - Last non-empty line already starts with # → append with a space
 * - Otherwise → insert \n\n before hashtags to separate from body
 */
export function appendHashtagsToContent(
  existingContent: string,
  newHashtags: string[],
): string {
  const formatted = newHashtags
    .map(tag => tag.startsWith('#') ? tag : `#${tag}`)
    .join('\n')

  if (!formatted) return existingContent

  const trimmed = existingContent.trim()
  if (!trimmed) return formatted

  const lines = trimmed.split('\n')
  const lastNonEmptyLine = [...lines].reverse().find(line => line.trim().length > 0)
  const endsWithHashtags = lastNonEmptyLine ? /^#\S/.test(lastNonEmptyLine.trim()) : false

  if (endsWithHashtags) {
    return `${trimmed}\n${formatted}`
  }
  return `${trimmed}\n\n${formatted}`
}

/**
 * Hook for AI-powered hashtag suggestions based on post content
 */
export function useAIHashtagSuggestions() {
  const { profile } = useAuth()
  const { isConfigured, loading: configLoading } = useAIConfig()

  const [aiSuggestions, setAISuggestions] = useState<string[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const generate = useCallback(async (params: {
    hook: string
    content: string
    topic?: string
    pillarName?: string
  }) => {
    if (!profile?.id || !isConfigured) return

    setLoading(true)
    setError(null)

    try {
      const result = await generateHashtagSuggestions(params)
      if (result) {
        setAISuggestions(result.items)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate hashtag suggestions')
    } finally {
      setLoading(false)
    }
  }, [profile?.id, isConfigured])

  const clear = useCallback(() => {
    setAISuggestions([])
    setError(null)
  }, [])

  return {
    aiSuggestions,
    loading,
    error,
    generate,
    clear,
    isAIAvailable: !configLoading && isConfigured,
  }
}
