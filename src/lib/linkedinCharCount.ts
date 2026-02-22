/**
 * LinkedIn character counting with escape-inflation awareness.
 *
 * LinkedIn's commentary field uses "little text" format which reserves:
 *   { } | \ * _ ~ @ [ ] ( ) < > #
 * When we publish, escapeLittleText() prepends a backslash to each
 * occurrence of every reserved character except # (kept for hashtags).
 * This inflates the character count. We must count the post-escape length
 * to accurately reflect what LinkedIn sees.
 */

export const LINKEDIN_MAX_CHARS = 3000

// Must match the regex in supabase/functions/_shared/linkedinMedia.ts
const LITTLE_TEXT_RESERVED = /[{}|\\*_~@[\]()<>]/g

/**
 * Calculate the LinkedIn character count for a given text, accounting for:
 * 1. Emoji characters counting as 2
 * 2. Little-text escape inflation (each reserved char adds 1 for the backslash)
 */
export function calculateLinkedInCharCount(text: string): number {
  let count = 0
  for (const char of text) {
    const codePoint = char.codePointAt(0) || 0
    const isEmoji =
      codePoint > 0x1f000 ||
      (codePoint >= 0x2600 && codePoint <= 0x27bf) ||
      (codePoint >= 0x1f300 && codePoint <= 0x1f9ff)
    count += isEmoji ? 2 : 1
  }

  // Add 1 for each reserved character that will get a backslash prepended
  const reservedMatches = text.match(LITTLE_TEXT_RESERVED)
  if (reservedMatches) {
    count += reservedMatches.length
  }

  return count
}

/**
 * Compose full LinkedIn post content from hook + body (same logic used in
 * PostDetail, PostDetailModal, and PostForm before publishing).
 */
export function composeLinkedInContent(
  hook: string | null | undefined,
  contentBody: string | null | undefined
): string {
  return [hook, contentBody].filter(Boolean).join('\n\n')
}
