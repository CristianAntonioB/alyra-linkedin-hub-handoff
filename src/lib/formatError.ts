// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Frontend error message formatter (defense-in-depth).
 *
 * Even though edge functions now sanitize errors before storing them,
 * old data may still contain raw JSON in post_failure_reason. This
 * utility ensures every error string rendered in the UI is human-readable.
 */

const MAX_ERROR_LENGTH = 300

const LINKEDIN_ERROR_CODE_MAP: Record<string, string> = {
  DUPLICATE_POST: 'This post has already been published to LinkedIn. Please modify the content before publishing again.',
  CONTENT_TOO_LONG: "Post content exceeds LinkedIn's character limit. Please shorten it.",
  CONTENT_POLICY_VIOLATION: 'LinkedIn rejected this post due to a content policy violation. Please review the content.',
  RATE_LIMIT_EXCEEDED: 'LinkedIn rate limit reached. Please wait a few minutes and try again.',
  INVALID_CONTENT: 'LinkedIn could not process this post content. Please check for invalid characters or formatting.',
  UNAUTHORIZED: 'LinkedIn authentication failed. Please reconnect your account in Settings.',
  FORBIDDEN: 'Your LinkedIn account does not have permission to publish. Please check your account settings.',
}

export function formatUserFacingError(error: string | null | undefined): string {
  if (!error) return 'An unknown error occurred.'

  // Try to detect and parse embedded JSON (e.g., "Failed to publish LinkedIn post: {...}")
  const jsonMatch = error.match(/\{[\s\S]*\}/)
  if (jsonMatch) {
    try {
      const parsed = JSON.parse(jsonMatch[0])

      // LinkedIn error format: errorDetails.inputErrors[].code
      const inputErrors = parsed?.errorDetails?.inputErrors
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
      if (parsed?.status === 429) return LINKEDIN_ERROR_CODE_MAP.RATE_LIMIT_EXCEEDED
      if (parsed?.status === 401 || parsed?.status === 403) return LINKEDIN_ERROR_CODE_MAP.UNAUTHORIZED
    } catch {
      // Not valid JSON — continue with string processing
    }

    // If JSON was found but couldn't extract a friendly message,
    // use the prefix before the JSON (e.g. "Failed to publish LinkedIn post")
    const prefixEnd = error.indexOf(jsonMatch[0])
    if (prefixEnd > 10) {
      return error.slice(0, prefixEnd).trim().replace(/:\s*$/, '')
    }
  }

  // Truncate long messages
  if (error.length > MAX_ERROR_LENGTH) {
    return error.slice(0, MAX_ERROR_LENGTH - 3) + '...'
  }

  return error
}
