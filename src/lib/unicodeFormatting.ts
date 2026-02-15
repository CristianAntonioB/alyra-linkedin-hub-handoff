/**
 * Unicode Text Formatting for LinkedIn
 *
 * LinkedIn doesn't support markdown. To display bold/italic text,
 * we convert characters to their Unicode Mathematical equivalents:
 * - Bold: Mathematical Bold (U+1D400–U+1D433, digits U+1D7CE–U+1D7D7)
 * - Italic: Mathematical Italic (U+1D434–U+1D467, lowercase 'h' → U+210E)
 */

// --- Build mapping tables programmatically ---

const BOLD_MAP = new Map<string, string>()
const ITALIC_MAP = new Map<string, string>()
const REVERSE_BOLD = new Map<string, string>()
const REVERSE_ITALIC = new Map<string, string>()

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

// --- Conversion functions ---

export function toUnicodeBold(text: string): string {
  let result = ''
  for (const char of text) {
    result += BOLD_MAP.get(char) ?? char
  }
  return result
}

export function fromUnicodeBold(text: string): string {
  let result = ''
  for (const char of text) {
    result += REVERSE_BOLD.get(char) ?? char
  }
  return result
}

export function toUnicodeItalic(text: string): string {
  let result = ''
  for (const char of text) {
    result += ITALIC_MAP.get(char) ?? char
  }
  return result
}

export function fromUnicodeItalic(text: string): string {
  let result = ''
  for (const char of text) {
    result += REVERSE_ITALIC.get(char) ?? char
  }
  return result
}

// --- Detection functions (for toggle behavior) ---

/** Returns true if every A-Z/a-z/0-9 character in the text is Unicode bold */
export function isUnicodeBold(text: string): boolean {
  let hasAlpha = false
  for (const char of text) {
    if (REVERSE_BOLD.has(char)) {
      hasAlpha = true
      continue
    }
    // If it's a regular A-Z/a-z/0-9, it's not fully bold
    if (/[A-Za-z0-9]/.test(char)) return false
    // Non-alphanumeric (space, punctuation) — ignore
  }
  return hasAlpha
}

/** Returns true if every A-Z/a-z character in the text is Unicode italic */
export function isUnicodeItalic(text: string): boolean {
  let hasAlpha = false
  for (const char of text) {
    if (REVERSE_ITALIC.has(char)) {
      hasAlpha = true
      continue
    }
    // If it's a regular A-Z/a-z, it's not fully italic (digits don't have italic variants)
    if (/[A-Za-z]/.test(char)) return false
  }
  return hasAlpha
}
