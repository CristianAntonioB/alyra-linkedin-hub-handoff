// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Shared error sanitization utility for Supabase Edge Functions
 * Prevents leaking internal error details to clients
 */

// LinkedIn API error codes → user-friendly messages
const LINKEDIN_ERROR_CODE_MAP: Record<string, string> = {
  DUPLICATE_POST: 'This post has already been published to LinkedIn. Please modify the content before publishing again.',
  CONTENT_TOO_LONG: 'Post content exceeds LinkedIn\'s character limit. Please shorten it.',
  CONTENT_POLICY_VIOLATION: 'LinkedIn rejected this post due to a content policy violation. Please review the content.',
  RATE_LIMIT_EXCEEDED: 'LinkedIn rate limit reached. Please wait a few minutes and try again.',
  INVALID_CONTENT: 'LinkedIn could not process this post content. Please check for invalid characters or formatting.',
  UNAUTHORIZED: 'LinkedIn authentication failed. Please reconnect your account in Settings.',
  FORBIDDEN: 'Your LinkedIn account does not have permission to publish. Please check your account settings.',
}

/**
 * Attempt to extract a user-friendly message from a LinkedIn API error
 * embedded as JSON inside an error string.
 */
function parseLinkedInErrorBody(message: string): string | null {
  const prefixes = [
    'Failed to publish LinkedIn post: ',
    'Failed to refresh LinkedIn token: ',
    'Failed to upload image to LinkedIn (init): ',
    'Failed to upload image to LinkedIn (binary): ',
    'Failed to fetch social metadata: ',
    'LinkedIn token exchange failed: ',
  ]

  for (const prefix of prefixes) {
    const idx = message.indexOf(prefix)
    if (idx === -1) continue
    const jsonStr = message.slice(idx + prefix.length)

    try {
      const body = JSON.parse(jsonStr)

      // LinkedIn error format: errorDetails.inputErrors[].code
      const inputErrors = body?.errorDetails?.inputErrors
      if (Array.isArray(inputErrors) && inputErrors.length > 0) {
        const code = inputErrors[0].code as string | undefined
        if (code && LINKEDIN_ERROR_CODE_MAP[code]) {
          return LINKEDIN_ERROR_CODE_MAP[code]
        }
        const desc = inputErrors[0].description
        if (typeof desc === 'string' && desc.length > 0) {
          return desc
        }
      }

      // HTTP status based
      if (body?.status === 429) return LINKEDIN_ERROR_CODE_MAP.RATE_LIMIT_EXCEEDED
      if (body?.status === 401 || body?.status === 403) return LINKEDIN_ERROR_CODE_MAP.UNAUTHORIZED
    } catch {
      // Not valid JSON — fall through
    }
  }

  return null
}

// Map of internal error patterns to safe user-facing messages
const ERROR_MAPPINGS: Array<{ pattern: RegExp; safeMessage: string }> = [
  // LinkedIn errors
  { pattern: /LinkedIn token exchange failed/i, safeMessage: 'LinkedIn authentication failed. Please try again.' },
  { pattern: /LinkedIn token refresh failed/i, safeMessage: 'LinkedIn session expired. Please reconnect your account.' },
  { pattern: /Failed to load LinkedIn profile/i, safeMessage: 'Could not retrieve LinkedIn profile. Please try again.' },
  { pattern: /Failed to publish LinkedIn post/i, safeMessage: 'Failed to publish post to LinkedIn. Please check your connection.' },
  { pattern: /Failed to upload image to LinkedIn/i, safeMessage: 'Image upload failed. The post was published without the image.' },
  { pattern: /Failed to refresh LinkedIn token/i, safeMessage: 'LinkedIn session expired. Please reconnect your account.' },

  // AI service errors
  { pattern: /OpenAI API error/i, safeMessage: 'AI service temporarily unavailable. Please try again.' },
  { pattern: /Anthropic API error/i, safeMessage: 'AI service temporarily unavailable. Please try again.' },

  // Network errors
  { pattern: /ECONNREFUSED|ETIMEDOUT|fetch failed/i, safeMessage: 'Service temporarily unavailable. Please try again.' },

  // Auth errors
  { pattern: /unauthorized|not authenticated/i, safeMessage: 'Please sign in to continue.' },
  { pattern: /forbidden|not authorized/i, safeMessage: 'You do not have permission to perform this action.' },
]

/**
 * Sanitize error message for client response
 * Logs full error server-side, returns safe message
 */
export function sanitizeErrorMessage(error: unknown): string {
  const message = error instanceof Error ? error.message : 'An unexpected error occurred.'

  // Log full error for debugging (server-side only)
  console.error('[Edge Function Error]', message)

  // Try to extract a specific LinkedIn error code first
  const linkedInFriendly = parseLinkedInErrorBody(message)
  if (linkedInFriendly) return linkedInFriendly

  // Check against known patterns
  for (const { pattern, safeMessage } of ERROR_MAPPINGS) {
    if (pattern.test(message)) {
      return safeMessage
    }
  }

  // Default safe message for unknown errors
  return 'An unexpected error occurred. Please try again.'
}

/**
 * Create a standardized error response with CORS headers
 */
export function createErrorResponse(
  status: number,
  error: unknown,
  corsHeaders: Record<string, string>
): Response {
  const safeMessage = sanitizeErrorMessage(error)

  return new Response(JSON.stringify({ success: false, error: safeMessage }), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}
