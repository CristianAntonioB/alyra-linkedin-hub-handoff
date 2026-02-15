/**
 * LinkedIn Marketing API Client
 *
 * Handles fetching post analytics from LinkedIn's Marketing API.
 * Reference: https://learn.microsoft.com/en-us/linkedin/marketing/
 */

import type { ReactionsBreakdown } from '@/lib/types'

const LINKEDIN_API_BASE = 'https://api.linkedin.com/v2'
const LINKEDIN_REST_BASE = 'https://api.linkedin.com/rest'

// LinkedIn API response types
export interface LinkedInPostAnalytics {
  urn: string
  impressionCount: number
  uniqueImpressionsCount: number
  shareCount: number
  likeCount: number
  commentCount: number
  clickCount: number
  engagement: number
  reactionsByType?: Record<string, number>
}

export interface LinkedInShare {
  id: string
  activity: string
  created: {
    time: number
  }
  text?: {
    text: string
  }
}

export interface SocialMetadata {
  urn: string
  reactionSummaries?: Array<{
    reactionType: string
    count: number
  }>
  totalShareStatistics?: {
    shareCount: number
    clickCount: number
    commentCount: number
    likeCount: number
    impressionCount: number
  }
}

// Phase 5: Post creation types
export type PostVisibility = 'PUBLIC' | 'CONNECTIONS'

export interface CreatePostRequest {
  text: string
  visibility?: PostVisibility
}

export interface CreatePostResponse {
  id: string  // The share/post URN
}

/**
 * LinkedIn API Client class
 */
export class LinkedInApiClient {
  private accessToken: string
  private memberId: string

  constructor(accessToken: string, memberId: string) {
    this.accessToken = accessToken
    this.memberId = memberId
  }

  /**
   * Make an authenticated request to LinkedIn API
   */
  private async fetch<T>(url: string, options: RequestInit = {}): Promise<T> {
    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
        'X-Restli-Protocol-Version': '2.0.0',
        'LinkedIn-Version': '202501',
        ...options.headers,
      },
    })

    if (!response.ok) {
      const error = await response.text()
      throw new Error(`LinkedIn API error (${response.status}): ${error}`)
    }

    return response.json()
  }

  /**
   * Get member's recent posts/shares
   */
  async getMemberPosts(count: number = 50): Promise<LinkedInShare[]> {
    const authorUrn = encodeURIComponent(`urn:li:person:${this.memberId}`)
    const url = `${LINKEDIN_API_BASE}/shares?q=owners&owners=${authorUrn}&count=${count}`

    const response = await this.fetch<{ elements: LinkedInShare[] }>(url)
    return response.elements || []
  }

  /**
   * Get analytics for a specific post
   */
  async getPostAnalytics(postUrn: string): Promise<LinkedInPostAnalytics | null> {
    try {
      // Use the socialMetadata endpoint for engagement stats
      const encodedUrn = encodeURIComponent(postUrn)
      const url = `${LINKEDIN_REST_BASE}/socialMetadata/${encodedUrn}`

      const metadata = await this.fetch<SocialMetadata>(url)

      // Build the analytics object from social metadata
      const stats = metadata.totalShareStatistics || {
        shareCount: 0,
        clickCount: 0,
        commentCount: 0,
        likeCount: 0,
        impressionCount: 0,
      }
      const reactionsByType: Record<string, number> = {}

      if (metadata.reactionSummaries) {
        for (const reaction of metadata.reactionSummaries) {
          reactionsByType[reaction.reactionType.toLowerCase()] = reaction.count
        }
      }

      return {
        urn: postUrn,
        impressionCount: stats.impressionCount || 0,
        uniqueImpressionsCount: stats.impressionCount || 0, // API doesn't always provide unique
        shareCount: stats.shareCount || 0,
        likeCount: stats.likeCount || 0,
        commentCount: stats.commentCount || 0,
        clickCount: stats.clickCount || 0,
        engagement: this.calculateEngagement(stats),
        reactionsByType,
      }
    } catch (error) {
      console.error(`Failed to get analytics for ${postUrn}:`, error)
      return null
    }
  }

  /**
   * Get analytics for multiple posts (batch)
   */
  async getBatchPostAnalytics(postUrns: string[]): Promise<Map<string, LinkedInPostAnalytics>> {
    const results = new Map<string, LinkedInPostAnalytics>()

    // LinkedIn API doesn't have a great batch endpoint for this,
    // so we fetch in parallel with rate limiting
    const batchSize = 5
    for (let i = 0; i < postUrns.length; i += batchSize) {
      const batch = postUrns.slice(i, i + batchSize)
      const promises = batch.map(urn => this.getPostAnalytics(urn))
      const batchResults = await Promise.all(promises)

      for (let j = 0; j < batch.length; j++) {
        const result = batchResults[j]
        if (result) {
          results.set(batch[j], result)
        }
      }

      // Rate limit: wait 200ms between batches
      if (i + batchSize < postUrns.length) {
        await new Promise(resolve => setTimeout(resolve, 200))
      }
    }

    return results
  }

  /**
   * Create a new post on LinkedIn (Phase 5)
   * Requires w_member_social scope
   */
  async createPost(request: CreatePostRequest): Promise<CreatePostResponse> {
    const authorUrn = `urn:li:person:${this.memberId}`

    // Use the UGC Posts API for creating posts
    const payload = {
      author: authorUrn,
      lifecycleState: 'PUBLISHED',
      specificContent: {
        'com.linkedin.ugc.ShareContent': {
          shareCommentary: {
            text: request.text,
          },
          shareMediaCategory: 'NONE',
        },
      },
      visibility: {
        'com.linkedin.ugc.MemberNetworkVisibility': request.visibility || 'PUBLIC',
      },
    }

    const response = await this.fetch<{ id: string }>(`${LINKEDIN_API_BASE}/ugcPosts`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    })

    return {
      id: response.id,
    }
  }

  /**
   * Delete a post from LinkedIn
   * Useful for testing or if a scheduled post needs to be removed
   */
  async deletePost(postUrn: string): Promise<void> {
    const encodedUrn = encodeURIComponent(postUrn)
    await this.fetch(`${LINKEDIN_API_BASE}/ugcPosts/${encodedUrn}`, {
      method: 'DELETE',
    })
  }

  /**
   * Get the member ID for this client
   */
  getMemberId(): string {
    return this.memberId
  }

  /**
   * Calculate engagement rate from stats
   */
  private calculateEngagement(stats: {
    impressionCount?: number
    likeCount?: number
    commentCount?: number
    shareCount?: number
    clickCount?: number
  }): number {
    const impressions = stats.impressionCount || 0
    if (impressions === 0) return 0

    const engagements =
      (stats.likeCount || 0) +
      (stats.commentCount || 0) +
      (stats.shareCount || 0) +
      (stats.clickCount || 0)

    return engagements / impressions
  }
}

/**
 * Convert LinkedIn reaction types to our ReactionsBreakdown format
 */
export function mapReactionsBreakdown(
  reactionsByType: Record<string, number> | undefined
): ReactionsBreakdown {
  if (!reactionsByType) return {}

  return {
    like: reactionsByType.like || reactionsByType.LIKE || 0,
    celebrate: reactionsByType.praise || reactionsByType.PRAISE || 0,
    support: reactionsByType.empathy || reactionsByType.EMPATHY || 0,
    love: reactionsByType.appreciation || reactionsByType.APPRECIATION || 0,
    insightful: reactionsByType.interest || reactionsByType.INTEREST || 0,
    funny: reactionsByType.entertainment || reactionsByType.ENTERTAINMENT || 0,
  }
}
