// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Shared rate limiting utility for Supabase Edge Functions
 * Uses in-memory sliding window per cold start
 * For production scale, consider using Redis or a Supabase table
 */

export interface RateLimitConfig {
  windowMs: number // Time window in milliseconds
  maxRequests: number // Max requests per window per identifier
  identifier: string // Unique key prefix (e.g., 'linkedin-auth')
}

export interface RateLimitResult {
  allowed: boolean
  remaining: number
  resetAt: Date
}

// In-memory store for rate limiting (persists per cold start)
const rateLimitStore = new Map<string, { count: number; resetAt: number }>()

// Cleanup old entries periodically
const CLEANUP_INTERVAL = 60000 // 1 minute
let lastCleanup = Date.now()

function cleanupExpiredEntries() {
  const now = Date.now()
  if (now - lastCleanup < CLEANUP_INTERVAL) return

  for (const [key, entry] of rateLimitStore.entries()) {
    if (now >= entry.resetAt) {
      rateLimitStore.delete(key)
    }
  }
  lastCleanup = now
}

/**
 * Check if a request is allowed under rate limits
 * @param userId - User identifier (profile ID or IP)
 * @param config - Rate limit configuration
 * @returns Rate limit result with remaining requests and reset time
 */
export function checkRateLimit(userId: string, config: RateLimitConfig): RateLimitResult {
  cleanupExpiredEntries()

  const key = `${config.identifier}:${userId}`
  const now = Date.now()

  const entry = rateLimitStore.get(key)

  if (!entry || now >= entry.resetAt) {
    // First request in new window
    rateLimitStore.set(key, {
      count: 1,
      resetAt: now + config.windowMs,
    })
    return {
      allowed: true,
      remaining: config.maxRequests - 1,
      resetAt: new Date(now + config.windowMs),
    }
  }

  if (entry.count >= config.maxRequests) {
    return {
      allowed: false,
      remaining: 0,
      resetAt: new Date(entry.resetAt),
    }
  }

  entry.count++
  return {
    allowed: true,
    remaining: config.maxRequests - entry.count,
    resetAt: new Date(entry.resetAt),
  }
}

/**
 * Create a 429 Too Many Requests response
 */
export function createRateLimitResponse(
  resetAt: Date,
  corsHeaders: Record<string, string>
): Response {
  const retryAfter = Math.ceil((resetAt.getTime() - Date.now()) / 1000)

  return new Response(
    JSON.stringify({
      success: false,
      error: 'Rate limit exceeded. Please try again later.',
      retryAfter,
    }),
    {
      status: 429,
      headers: {
        ...corsHeaders,
        'Content-Type': 'application/json',
        'Retry-After': retryAfter.toString(),
      },
    }
  )
}

// Pre-configured rate limits per function
export const RATE_LIMITS = {
  'linkedin-auth': {
    windowMs: 15 * 60 * 1000, // 15 minutes
    maxRequests: 10,
    identifier: 'linkedin-auth',
  },
  'linkedin-actions': {
    windowMs: 5 * 60 * 1000, // 5 minutes
    maxRequests: 30,
    identifier: 'linkedin-actions',
  },
  'ai-generate': {
    windowMs: 60 * 1000, // 1 minute
    maxRequests: 20,
    identifier: 'ai-generate',
  },
} as const
