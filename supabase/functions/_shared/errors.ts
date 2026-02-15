/**
 * Shared error sanitization utility for Supabase Edge Functions
 * Prevents leaking internal error details to clients
 */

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
