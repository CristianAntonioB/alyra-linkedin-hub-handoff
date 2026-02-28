// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Unicode Text Formatting for LinkedIn
 *
 * LinkedIn doesn't support markdown. To display bold/italic text,
 * we convert characters to their Unicode Mathematical equivalents:
 * - Bold: Mathematical Bold (U+1D400–U+1D433, digits U+1D7CE–U+1D7D7)
 * - Italic: Mathematical Italic (U+1D434–U+1D467, lowercase 'h' → U+210E)
 * - Bold Italic: Mathematical Bold Italic (U+1D468–U+1D49B)
 */

// --- Build mapping tables programmatically ---

const BOLD_MAP = new Map<string, string>()
const ITALIC_MAP = new Map<string, string>()
const BOLD_ITALIC_MAP = new Map<string, string>()
const REVERSE_BOLD = new Map<string, string>()
const REVERSE_ITALIC = new Map<string, string>()
const REVERSE_BOLD_ITALIC = new Map<string, string>()

// Cross-format maps: bold char → bold-italic char, italic char → bold-italic char
const BOLD_TO_BOLD_ITALIC = new Map<string, string>()
const ITALIC_TO_BOLD_ITALIC = new Map<string, string>()
const BOLD_ITALIC_TO_BOLD = new Map<string, string>()
const BOLD_ITALIC_TO_ITALIC = new Map<string, string>()

// Bold A-Z
for (let i = 0; i < 26; i++) {
  const regular = String.fromCharCode(65 + i)
  const bold = String.fromCodePoint(0x1d400 + i)
  BOLD_MAP.set(regular, bold)
  REVERSE_BOLD.set(bold, regular)
}

// Bold a-z
for (let i = 0; i < 26; i++) {
  const regular = String.fromCharCode(97 + i)
  const bold = String.fromCodePoint(0x1d41a + i)
  BOLD_MAP.set(regular, bold)
  REVERSE_BOLD.set(bold, regular)
}

// Bold 0-9
for (let i = 0; i < 10; i++) {
  const regular = String.fromCharCode(48 + i)
  const bold = String.fromCodePoint(0x1d7ce + i)
  BOLD_MAP.set(regular, bold)
  REVERSE_BOLD.set(bold, regular)
}

// Italic A-Z
for (let i = 0; i < 26; i++) {
  const regular = String.fromCharCode(65 + i)
  const italic = String.fromCodePoint(0x1d434 + i)
  ITALIC_MAP.set(regular, italic)
  REVERSE_ITALIC.set(italic, regular)
}

// Italic a-z (special case: 'h' at U+1D455 is missing, use U+210E instead)
for (let i = 0; i < 26; i++) {
  const regular = String.fromCharCode(97 + i)
  const italic = i === 7 // 'h'
    ? String.fromCodePoint(0x210e)
    : String.fromCodePoint(0x1d44e + i)
  ITALIC_MAP.set(regular, italic)
  REVERSE_ITALIC.set(italic, regular)
}

// Bold Italic A-Z
for (let i = 0; i < 26; i++) {
  const regular = String.fromCharCode(65 + i)
  const boldItalic = String.fromCodePoint(0x1d468 + i)
  BOLD_ITALIC_MAP.set(regular, boldItalic)
  REVERSE_BOLD_ITALIC.set(boldItalic, regular)
}

// Bold Italic a-z
for (let i = 0; i < 26; i++) {
  const regular = String.fromCharCode(97 + i)
  const boldItalic = String.fromCodePoint(0x1d482 + i)
  BOLD_ITALIC_MAP.set(regular, boldItalic)
  REVERSE_BOLD_ITALIC.set(boldItalic, regular)
}

// Cross-format mappings: bold ↔ bold-italic, italic ↔ bold-italic
for (let i = 0; i < 26; i++) {
  const boldUpper = String.fromCodePoint(0x1d400 + i)
  const boldLower = String.fromCodePoint(0x1d41a + i)
  const italicUpper = String.fromCodePoint(0x1d434 + i)
  const italicLower = i === 7
    ? String.fromCodePoint(0x210e)
    : String.fromCodePoint(0x1d44e + i)
  const biUpper = String.fromCodePoint(0x1d468 + i)
  const biLower = String.fromCodePoint(0x1d482 + i)

  BOLD_TO_BOLD_ITALIC.set(boldUpper, biUpper)
  BOLD_TO_BOLD_ITALIC.set(boldLower, biLower)
  ITALIC_TO_BOLD_ITALIC.set(italicUpper, biUpper)
  ITALIC_TO_BOLD_ITALIC.set(italicLower, biLower)
  BOLD_ITALIC_TO_BOLD.set(biUpper, boldUpper)
  BOLD_ITALIC_TO_BOLD.set(biLower, boldLower)
  BOLD_ITALIC_TO_ITALIC.set(biUpper, italicUpper)
  BOLD_ITALIC_TO_ITALIC.set(biLower, italicLower)
}

// --- Conversion functions ---

export function toUnicodeBold(text: string): string {
  let result = ''
  for (const char of text) {
    // If already italic, promote to bold-italic
    const bi = ITALIC_TO_BOLD_ITALIC.get(char)
    if (bi) { result += bi; continue }
    result += BOLD_MAP.get(char) ?? char
  }
  return result
}

export function fromUnicodeBold(text: string): string {
  let result = ''
  for (const char of text) {
    // If bold-italic, demote to italic (remove bold, keep italic)
    const it = BOLD_ITALIC_TO_ITALIC.get(char)
    if (it) { result += it; continue }
    result += REVERSE_BOLD.get(char) ?? char
  }
  return result
}

export function toUnicodeItalic(text: string): string {
  let result = ''
  for (const char of text) {
    // If already bold, promote to bold-italic
    const bi = BOLD_TO_BOLD_ITALIC.get(char)
    if (bi) { result += bi; continue }
    result += ITALIC_MAP.get(char) ?? char
  }
  return result
}

export function fromUnicodeItalic(text: string): string {
  let result = ''
  for (const char of text) {
    // If bold-italic, demote to bold (remove italic, keep bold)
    const b = BOLD_ITALIC_TO_BOLD.get(char)
    if (b) { result += b; continue }
    result += REVERSE_ITALIC.get(char) ?? char
  }
  return result
}

// --- Detection functions (for toggle behavior) ---

/** Returns true if every A-Z/a-z/0-9 character in the text is Unicode bold (or bold-italic) */
export function isUnicodeBold(text: string): boolean {
  let hasAlpha = false
  for (const char of text) {
    if (REVERSE_BOLD.has(char) || REVERSE_BOLD_ITALIC.has(char)) {
      hasAlpha = true
      continue
    }
    // If it's a regular A-Z/a-z/0-9, it's not fully bold
    if (/[A-Za-z0-9]/.test(char)) return false
    // Non-alphanumeric (space, punctuation) — ignore
  }
  return hasAlpha
}

/** Returns true if every A-Z/a-z character in the text is Unicode italic (or bold-italic) */
export function isUnicodeItalic(text: string): boolean {
  let hasAlpha = false
  for (const char of text) {
    if (REVERSE_ITALIC.has(char) || REVERSE_BOLD_ITALIC.has(char)) {
      hasAlpha = true
      continue
    }
    // If it's a regular A-Z/a-z, it's not fully italic (digits don't have italic variants)
    if (/[A-Za-z]/.test(char)) return false
  }
  return hasAlpha
}

// --- Markdown-to-Unicode conversion (safety net for AI output) ---

/** Convert markdown **bold** and *italic* to Unicode equivalents for LinkedIn */
export function convertMarkdownToUnicode(text: string): string {
  // Convert **bold** first (greedy but non-overlapping)
  text = text.replace(/\*\*(.+?)\*\*/g, (_, content) => toUnicodeBold(content))
  // Convert remaining *italic* (single asterisk, not part of a double)
  text = text.replace(/(?<!\*)\*(?!\*)(.+?)(?<!\*)\*(?!\*)/g, (_, content) => toUnicodeItalic(content))
  return text
}

/** Strip any remaining unmatched markdown asterisks (final safety net before publishing) */
export function stripMarkdownAsterisks(text: string): string {
  // First convert any matched pairs to Unicode
  text = convertMarkdownToUnicode(text)
  // Then remove any remaining orphaned asterisks that aren't bullet points
  // Only strip sequences of 1-3 asterisks that aren't at the start of a line (bullet points use •)
  text = text.replace(/(?<=\S)\*{1,3}(?=\s|$)/g, '')
  text = text.replace(/(?<=^|\s)\*{1,3}(?=\S)/gm, '')
  return text
}
