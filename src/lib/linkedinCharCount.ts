// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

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
 *
 * Applies stripMarkdownAsterisks as a safety net to ensure no stray
 * markdown **bold** or *italic* markers reach LinkedIn (which renders
 * them as literal asterisks).
 */
export function composeLinkedInContent(
  hook: string | null | undefined,
  contentBody: string | null | undefined
): string {
  const raw = [hook, contentBody].filter(Boolean).join('\n\n')
  return stripMarkdownAsterisks(raw)
}

// Inline safety net — converts matched markdown pairs to Unicode,
// then removes orphaned asterisks that aren't bullet points.
function stripMarkdownAsterisks(text: string): string {
  // Convert **bold** pairs to Unicode bold
  text = text.replace(/\*\*(.+?)\*\*/g, (_, content) => {
    // Lazy import to avoid circular deps — the function is pure
    let result = ''
    for (const ch of content as string) {
      const code = ch.charCodeAt(0)
      if (code >= 65 && code <= 90) result += String.fromCodePoint(0x1d400 + (code - 65))
      else if (code >= 97 && code <= 122) result += String.fromCodePoint(0x1d41a + (code - 97))
      else if (code >= 48 && code <= 57) result += String.fromCodePoint(0x1d7ce + (code - 48))
      else result += ch
    }
    return result
  })
  // Convert remaining *italic* pairs
  text = text.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, (_, content) => {
    let result = ''
    for (const ch of content as string) {
      const code = ch.charCodeAt(0)
      if (code >= 65 && code <= 90) result += String.fromCodePoint(0x1d434 + (code - 65))
      else if (code >= 97 && code <= 122) {
        result += (code - 97) === 7
          ? String.fromCodePoint(0x210e)
          : String.fromCodePoint(0x1d44e + (code - 97))
      } else result += ch
    }
    return result
  })
  // Remove orphaned asterisks that aren't bullet points (• is used for bullets)
  text = text.replace(/(?<=\S)\*{1,3}(?=\s|$)/g, '')
  text = text.replace(/(?<=^|\s)\*{1,3}(?=\S)/gm, '')
  return text
}
