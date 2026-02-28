// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo } from 'react'
import type { ContentQualityScore, ContentQualityIssue, CTAType } from '@/lib/types'
import { extractHashtags } from '@/hooks/useHashtags'

// ─── Constants ────────────────────────────────────────────────────────

const READING_SPEED_WPM = 200

const WORD_COUNT_SWEET_SPOT_TEXT = { min: 150, max: 300 }
const WORD_COUNT_SWEET_SPOT_IMAGE = { min: 80, max: 200 }

// ─── Hook patterns by category ───────────────────────────────────────

const HOOK_PATTERNS: Record<string, RegExp[]> = {
  curiosity: [
    /^(?:Here's|Here is) (?:why|how|what|the)/i,
    /^(?:The|A) (?:secret|truth|reality|problem|reason|biggest)/i,
    /^(?:What if|Imagine|Picture this)/i,
    /^(?:You're|You are) (?:probably|likely|not)/i,
    /^(?:There's|There is) (?:a|one) (?:thing|reason|trick|secret)/i,
  ],
  authority: [
    /^(?:I|We) (?:just|recently|finally)/i,
    /^(?:After|In) \d+/i,
    /^(?:I've|I have) (?:spent|invested|helped|built|analyzed|reviewed|managed)/i,
    /^(?:Last (?:year|month|week|quarter))/i,
  ],
  contrarian: [
    /^(?:Stop|Don't|Never|Avoid|Quit)/i,
    /^(?:Unpopular opinion|Hot take|Controversial|Bold claim)/i,
    /^(?:Most people|Nobody|Everyone) (?:think|believe|get|miss)/i,
    /^(?:Forget|Ignore) (?:everything|what|the)/i,
  ],
  listicle: [
    /^\d+ (?:ways|tips|reasons|things|mistakes|lessons|signs|habits|rules|steps)/i,
  ],
  storytelling: [
    /^(?:I was|I used to|I remember|I almost|I nearly|I thought)/i,
    /^(?:Two|Three|Four|Five|Six|Seven|Eight|Nine|Ten) (?:years?|months?|weeks?) ago/i,
    /^(?:It was|It happened|That moment|The day)/i,
  ],
  question: [
    /\?$/,
    /^(?:Why do|Why are|Why is|How do|How can|What makes|What if|When was|Have you)/i,
  ],
  data: [
    /^\d+%/,
    /^(?:Only|Just|Nearly|Almost|Over|More than) \d/i,
  ],
  vulnerability: [
    /^(?:I failed|I was wrong|I made a mistake|I got fired|I lost|My biggest failure)/i,
    /^(?:The hardest|The worst|The most embarrassing)/i,
  ],
}

const ALL_HOOK_PATTERNS = Object.values(HOOK_PATTERNS).flat()

const POWER_WORDS = /\b(?:secret|mistake|truth|proven|surprising|shocking|revealed|unexpected|little-known|underrated|overrated|powerful|dangerous|critical|essential)\b/i

const CONTAINS_NUMBER = /\d/

// ─── CTA patterns (expanded) ─────────────────────────────────────────

const CTA_PATTERNS: Record<string, RegExp[]> = {
  Question: [
    /\?/,
    /(?:what do you|how do you|have you ever|when was the last time)/i,
    /(?:curious to (?:hear|know)|would love to (?:hear|know))/i,
  ],
  DM: [
    /(?:DM|message|reach out|send me a message|drop me a line|hit me up)/i,
    /(?:inbox|reply to this)/i,
  ],
  Comment: [
    /(?:comment|share your|tell me|what do you think|thoughts\??|drop a|let me know|tag someone)/i,
    /(?:share (?:your|a)|in the comments)/i,
  ],
  Link: [
    /(?:link|check out|visit|download|grab|click|tap|swipe up|learn more|read more|full (?:post|article|guide))/i,
    /(?:in (?:my|the) bio|first comment)/i,
  ],
  Poll: [
    /(?:vote|poll|which one|option [A-D]|choose)/i,
  ],
}

// All CTA patterns combined (for soft detection when ctaType is None)
const ALL_CTA_PATTERNS = Object.values(CTA_PATTERNS).flat()

// ─── Emoji detection ──────────────────────────────────────────────────

const EMOJI_REGEX = /[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}]/gu

const EMOJI_LINE_START = /^[\u{1F600}-\u{1F64F}\u{1F300}-\u{1F5FF}\u{1F680}-\u{1F6FF}\u{1F1E0}-\u{1F1FF}\u{2600}-\u{26FF}\u{2700}-\u{27BF}\u{1F900}-\u{1F9FF}\u{1FA00}-\u{1FA6F}\u{1FA70}-\u{1FAFF}]/u

// Common acronyms to exclude from ALL CAPS detection
const COMMON_ACRONYMS = new Set([
  'AI', 'CEO', 'CTO', 'CFO', 'COO', 'CMO', 'VP', 'ROI', 'KPI', 'B2B', 'B2C',
  'SaaS', 'SAAS', 'API', 'SEO', 'HR', 'PR', 'IT', 'UI', 'UX', 'PM', 'QA',
  'OK', 'US', 'EU', 'UK', 'MBA', 'PhD', 'CRM', 'ERP', 'IPO', 'VC', 'PE',
  'AR', 'VR', 'ML', 'NLP', 'AWS', 'GCP', 'CX', 'DM', 'OKR',
])

// ─── LinkedIn cliché patterns ─────────────────────────────────────────

const CLICHES_HIGH: { pattern: RegExp; label: string }[] = [
  { pattern: /(?:I'm|I am) (?:excited|thrilled|delighted|honored|humbled) to (?:announce|share)/i, label: "I'm excited to announce" },
  { pattern: /(?:Agree|Thoughts)\s*\?\s*$/m, label: 'Agree?/Thoughts?' },
  { pattern: /let that sink in/i, label: 'Let that sink in' },
  { pattern: /read that again/i, label: 'Read that again' },
  { pattern: /^this[.!]\s*$/im, label: 'This.' },
  { pattern: /say it louder for the people in the back/i, label: 'Say it louder...' },
  { pattern: /if you(?:'re| are) not (?:doing|using) this,? you(?:'re| are) (?:behind|missing out)/i, label: "If you're not doing this..." },
]

const CLICHES_MEDIUM: { pattern: RegExp; label: string }[] = [
  { pattern: /game[- ]?changer/i, label: 'game-changer' },
  { pattern: /paradigm shift/i, label: 'paradigm shift' },
  { pattern: /it(?:'s| is) not rocket science/i, label: "it's not rocket science" },
  { pattern: /let me (?:be clear|be honest|tell you)/i, label: 'let me be honest' },
  { pattern: /(?:hustle|grind|rise and grind)/i, label: 'hustle/grind' },
]

const CLICHES_LOW: { pattern: RegExp; label: string }[] = [
  { pattern: /at the end of the day/i, label: 'at the end of the day' },
  { pattern: /to be (?:honest|fair)/i, label: 'to be honest' },
  { pattern: /(?:bottom line|long story short)/i, label: 'bottom line' },
  { pattern: /\b(?:synergy|leverage|disrupt(?:ive)?|pivot)\b/i, label: 'buzzword' },
]

const CLICHE_ALTERNATIVES: Record<string, string> = {
  "I'm excited to announce": 'Lead with what you\'re announcing, not how you feel about it',
  'Agree?/Thoughts?': 'Ask a specific question about the reader\'s experience',
  'Let that sink in': 'Trust your reader — the content speaks for itself',
  'Read that again': 'If it\'s worth re-reading, the content itself will prompt that',
  'This.': 'Replace with a specific comment or remove the filler line',
  'Say it louder...': 'The emphasis is already made by the content',
  "If you're not doing this...": 'Share the benefit directly instead of using fear',
  'game-changer': 'Describe the specific impact instead of a buzzword',
  'paradigm shift': 'Describe what actually changed',
  "it's not rocket science": 'Just explain the simple approach directly',
  'let me be honest': 'Be honest without announcing it — the content will feel more authentic',
  'hustle/grind': 'Describe your actual process or effort',
  'at the end of the day': 'State your conclusion directly',
  'to be honest': 'Just say it — no disclaimer needed',
  'bottom line': 'State the takeaway directly',
  'buzzword': 'Use a concrete verb instead of a buzzword',
}

// ─── List-like line detection ─────────────────────────────────────────

const LIST_LINE_PATTERN = /^(?:[-*>•→] |\d+[.)]\s)/

// ─── Utilities ────────────────────────────────────────────────────────

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function countSyllables(word: string): number {
  const w = word.toLowerCase().replace(/[^a-z]/g, '')
  if (w.length <= 3) return 1
  let count = 0
  let prevVowel = false
  for (const ch of w) {
    const isVowel = 'aeiouy'.includes(ch)
    if (isVowel && !prevVowel) count++
    prevVowel = isVowel
  }
  if (w.endsWith('e') && count > 1) count--
  return Math.max(1, count)
}

function stddev(values: number[]): number {
  if (values.length < 2) return 0
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const sq = values.reduce((a, v) => a + (v - mean) ** 2, 0) / values.length
  return Math.sqrt(sq)
}

// ─── Compute Functions ────────────────────────────────────────────────

function computeHookStrength(hook: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  if (!hook.trim()) {
    issues.push({ type: 'warning', category: 'hook', message: 'Add a hook to grab attention in the first line' })
    return { score: 0, issues }
  }

  let score = 0.35

  // Length check: 5-15 words is ideal
  const hookWords = countWords(hook)
  if (hookWords >= 5 && hookWords <= 15) {
    score += 0.20
  } else if (hookWords < 5) {
    issues.push({ type: 'info', category: 'hook', message: 'Hook is very short — try to make it more specific' })
    score += 0.08
  } else {
    issues.push({ type: 'info', category: 'hook', message: 'Hook is long — shorter hooks tend to get more reads' })
    score += 0.10
  }

  // Pattern matching (expanded)
  const matchesPattern = ALL_HOOK_PATTERNS.some((p) => p.test(hook))
  if (matchesPattern) {
    score += 0.25
    issues.push({ type: 'success', category: 'hook', message: 'Hook uses a proven engagement pattern' })
  }

  // Power words bonus
  if (POWER_WORDS.test(hook)) {
    score += 0.10
  }

  // Specificity bonus — contains a number
  if (CONTAINS_NUMBER.test(hook)) {
    score += 0.10
  }

  return { score: Math.min(score, 1), issues }
}

function computeReadability(content: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  if (!content.trim()) return { score: 0, issues }

  const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 0)
  const words = content.trim().split(/\s+/).filter(Boolean)
  const wordCount = words.length
  const avgSentenceLength = sentences.length > 0 ? wordCount / sentences.length : 0

  let score = 0.30

  // Average sentence length (target: 10-20 words)
  if (avgSentenceLength <= 20) {
    score += 0.20
  } else if (avgSentenceLength <= 30) {
    score += 0.10
    issues.push({ type: 'info', category: 'readability', message: 'Consider breaking long sentences for easier scanning' })
  } else {
    issues.push({ type: 'warning', category: 'readability', message: 'Sentences are too long — aim for 10-20 words per sentence' })
  }

  // Sentence length variance — mix of short punchy + medium is good
  const sentenceLengths = sentences.map((s) => countWords(s))
  if (sentenceLengths.length >= 3 && stddev(sentenceLengths) > 4) {
    score += 0.10
  }

  // Short paragraphs (split on double newline)
  const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim().length > 0)
  const avgParaSentences = paragraphs.length > 0
    ? sentences.length / paragraphs.length
    : sentences.length
  if (avgParaSentences <= 3) {
    score += 0.15
  } else if (avgParaSentences > 4) {
    issues.push({ type: 'info', category: 'readability', message: 'Break long paragraphs into 1-3 sentences each' })
  }

  // Line breaks (LinkedIn favors short paragraphs)
  const lines = content.split('\n').filter((l) => l.trim().length > 0)
  if (lines.length >= 3) {
    score += 0.15
  } else if (wordCount > 50) {
    issues.push({ type: 'info', category: 'readability', message: 'Add line breaks to improve readability' })
  }

  // Flesch-Kincaid lite — reading level check
  if (words.length >= 30) {
    const totalSyllables = words.reduce((sum, w) => sum + countSyllables(w), 0)
    const avgSyllablesPerWord = totalSyllables / words.length
    // Simplified FK grade: 0.39 * ASL + 11.8 * ASW - 15.59
    const gradeLevel = 0.39 * avgSentenceLength + 11.8 * avgSyllablesPerWord - 15.59
    if (gradeLevel >= 6 && gradeLevel <= 10) {
      score += 0.10
    } else if (gradeLevel > 12) {
      issues.push({ type: 'info', category: 'readability', message: 'Simplify your language — aim for 8th grade reading level' })
    }
  }

  return { score: Math.min(score, 1), issues }
}

function computeCtaClarity(ctaType: CTAType | undefined, fullContent: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  const contentLength = fullContent.length
  const lastQuarter = fullContent.slice(Math.floor(contentLength * 0.75))

  if (!ctaType || ctaType === 'None') {
    // Soft CTA detection
    const hasImplicitCta = ALL_CTA_PATTERNS.some((p) => p.test(fullContent))
    if (hasImplicitCta) {
      issues.push({ type: 'info', category: 'cta', message: 'Your content has implicit CTA language — consider selecting a CTA type' })
      return { score: 0.45, issues }
    }
    issues.push({ type: 'info', category: 'cta', message: 'Posts with a clear CTA get 2-3x more engagement' })
    return { score: 0.3, issues }
  }

  let score = 0.55

  // Check if content includes CTA-like language for the selected type
  const patterns = CTA_PATTERNS[ctaType]
  const matchesContent = patterns?.some((p) => p.test(fullContent))

  if (matchesContent) {
    score += 0.25
    issues.push({ type: 'success', category: 'cta', message: `Content includes ${ctaType.toLowerCase()}-style CTA language` })

    // Placement bonus — CTA language in last 25% of content
    const matchesEnd = patterns.some((p) => p.test(lastQuarter))
    if (matchesEnd) {
      score += 0.15
    }
  } else {
    issues.push({ type: 'info', category: 'cta', message: `Add explicit ${ctaType.toLowerCase()} language to reinforce your CTA` })
    score += 0.10
  }

  // Specificity bonus — CTA contains a number or specific action
  if (/\d/.test(lastQuarter) || /(?:top \d|your #?\d|one thing)/i.test(lastQuarter)) {
    score += 0.05
  }

  return { score: Math.min(score, 1), issues }
}

function computeLengthOptimality(wordCount: number, hasImage: boolean): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  const sweetSpot = hasImage ? WORD_COUNT_SWEET_SPOT_IMAGE : WORD_COUNT_SWEET_SPOT_TEXT

  if (wordCount === 0) {
    issues.push({ type: 'warning', category: 'length', message: 'Add content to your post' })
    return { score: 0, issues }
  }

  if (wordCount < (hasImage ? 30 : 50)) {
    issues.push({ type: 'warning', category: 'length', message: `Post is very short — aim for at least ${sweetSpot.min} words` })
    return { score: 0.2, issues }
  }

  if (wordCount >= sweetSpot.min && wordCount <= sweetSpot.max) {
    const label = hasImage ? 'for an image post' : 'for LinkedIn'
    issues.push({ type: 'success', category: 'length', message: `${wordCount} words — perfect length ${label}` })
    return { score: 1, issues }
  }

  if (wordCount < sweetSpot.min) {
    const ratio = wordCount / sweetSpot.min
    issues.push({ type: 'info', category: 'length', message: `${wordCount} words — consider expanding to ${sweetSpot.min}+ words` })
    return { score: 0.4 + ratio * 0.4, issues }
  }

  // Over the sweet spot
  if (wordCount <= 500) {
    issues.push({ type: 'info', category: 'length', message: `${wordCount} words — slightly long but OK if valuable` })
    return { score: 0.7, issues }
  }

  issues.push({ type: 'warning', category: 'length', message: `${wordCount} words — very long posts get less engagement` })
  return { score: 0.4, issues }
}

function computeStructure(content: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  const words = countWords(content)

  if (words < 50) return { score: 0.5, issues }

  let score = 0.30
  const lines = content.split('\n')
  const nonEmptyLines = lines.filter((l) => l.trim().length > 0)

  if (nonEmptyLines.length < 3) {
    issues.push({ type: 'warning', category: 'structure', message: 'Your post looks like a wall of text — add line breaks between ideas' })
    return { score: 0.15, issues }
  }

  // Whitespace usage — count paragraph separators
  const separators = (content.match(/\n\s*\n/g) || []).length
  if (separators >= 3) {
    score += 0.25
  } else if (separators >= 1) {
    score += 0.12
  } else {
    issues.push({ type: 'info', category: 'structure', message: 'Add empty lines between paragraphs for better scanning' })
  }

  // List-like patterns
  const listLines = nonEmptyLines.filter((l) =>
    LIST_LINE_PATTERN.test(l.trim()) || EMOJI_LINE_START.test(l.trim())
  )
  if (listLines.length >= 2) {
    score += 0.20
    issues.push({ type: 'success', category: 'structure', message: 'Good use of list formatting' })
  }

  // Power lines — standalone short lines for emphasis
  const powerLines = nonEmptyLines.filter((l) => {
    const w = countWords(l)
    return w >= 1 && w <= 7
  })
  if (powerLines.length >= 1 && powerLines.length <= nonEmptyLines.length * 0.5) {
    score += 0.15
  }

  // Penalize very long paragraphs (>4 visual lines in a paragraph block)
  const paragraphs = content.split(/\n\s*\n/).filter((p) => p.trim().length > 0)
  const longParas = paragraphs.filter((p) => {
    const paraLines = p.split('\n').filter((l) => l.trim().length > 0)
    return paraLines.length > 4
  })
  if (longParas.length > 0) {
    score -= Math.min(longParas.length * 0.10, 0.20)
    issues.push({ type: 'info', category: 'structure', message: 'Break up long blocks — 1-3 lines per paragraph works best on LinkedIn' })
  }

  return { score: Math.max(0, Math.min(score, 1)), issues }
}

function computeHashtagQuality(content: string, hook: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  const fullText = `${hook}\n\n${content}`
  const hashtags = extractHashtags(fullText)
  const count = hashtags.length

  let score: number

  if (count === 0) {
    issues.push({ type: 'info', category: 'hashtags', message: 'Add 3-5 hashtags for better reach' })
    score = 0.3
  } else if (count <= 2) {
    issues.push({ type: 'info', category: 'hashtags', message: `${count} hashtag${count > 1 ? 's' : ''} — add a couple more to reach the 3-5 sweet spot` })
    score = 0.5
  } else if (count <= 5) {
    issues.push({ type: 'success', category: 'hashtags', message: `${count} hashtags — optimal range` })
    score = 0.9
  } else if (count <= 7) {
    issues.push({ type: 'info', category: 'hashtags', message: `${count} hashtags — consider reducing to 3-5` })
    score = 0.6
  } else {
    issues.push({ type: 'warning', category: 'hashtags', message: `${count} hashtags — too many can reduce reach` })
    score = 0.3
  }

  // Penalty for hashtags in hook
  const hookHashtags = extractHashtags(hook)
  if (hookHashtags.length > 0) {
    score -= 0.15
    issues.push({ type: 'info', category: 'hashtags', message: 'Move hashtags out of your hook for a cleaner first line' })
  }

  // Bonus for hashtags clustered at end
  if (count > 0 && content.trim().length > 0) {
    const contentLen = content.length
    const lastFifth = content.slice(Math.floor(contentLen * 0.8))
    const endHashtags = extractHashtags(lastFifth)
    if (endHashtags.length >= count * 0.7) {
      score += 0.10
    }
  }

  return { score: Math.max(0, Math.min(score, 1)), issues }
}

function computeFormatting(content: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  if (!content.trim()) return { score: 0.5, issues }

  let score = 0.5

  // Emoji count
  const emojis = content.match(EMOJI_REGEX) || []
  const emojiCount = emojis.length

  // Detect emoji-as-bullet pattern
  const lines = content.split('\n').filter((l) => l.trim().length > 0)
  const emojiBulletLines = lines.filter((l) => EMOJI_LINE_START.test(l.trim()))
  const emojiBulletCount = emojiBulletLines.length

  // Effective non-bullet emojis
  const effectiveEmojiCount = Math.max(0, emojiCount - emojiBulletCount)

  if (effectiveEmojiCount === 0 && emojiBulletCount === 0) {
    issues.push({ type: 'info', category: 'formatting', message: 'Adding 1-3 emojis can boost engagement on LinkedIn' })
  } else if (effectiveEmojiCount <= 3) {
    score = 1.0
    issues.push({ type: 'success', category: 'formatting', message: 'Good emoji usage' })
  } else if (effectiveEmojiCount <= 6) {
    score = 0.7
    issues.push({ type: 'info', category: 'formatting', message: 'Slightly heavy emoji usage — consider reducing' })
  } else {
    score = 0.4
    issues.push({ type: 'warning', category: 'formatting', message: 'Excessive emojis can look unprofessional' })
  }

  // Emoji bullets are a positive formatting signal
  if (emojiBulletCount >= 2) {
    score = Math.min(score + 0.10, 1)
  }

  // ALL CAPS words (excluding common acronyms)
  const wordsArr = content.split(/\s+/).filter(Boolean)
  const allCapsWords = wordsArr.filter(
    (w) => w.length >= 2 && w === w.toUpperCase() && /[A-Z]/.test(w) && !COMMON_ACRONYMS.has(w)
  )

  if (allCapsWords.length >= 1 && allCapsWords.length <= 2) {
    score = Math.min(score + 0.05, 1)
  } else if (allCapsWords.length >= 6) {
    score = Math.max(score - 0.15, 0)
    issues.push({ type: 'warning', category: 'formatting', message: 'Too many ALL CAPS words can feel aggressive' })
  }

  return { score: Math.max(0, Math.min(score, 1)), issues }
}

function computeOriginality(content: string, hook: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  const fullText = `${hook}\n\n${content}`

  let score = 1.0

  // High severity clichés
  for (const { pattern, label } of CLICHES_HIGH) {
    if (pattern.test(fullText)) {
      score -= 0.20
      const alt = CLICHE_ALTERNATIVES[label]
      issues.push({
        type: 'warning',
        category: 'originality',
        message: alt ? `"${label}" is overused — ${alt.toLowerCase()}` : `"${label}" is an overused LinkedIn cliché`,
      })
    }
  }

  // Medium severity clichés
  for (const { pattern, label } of CLICHES_MEDIUM) {
    if (pattern.test(fullText)) {
      score -= 0.10
      const alt = CLICHE_ALTERNATIVES[label]
      issues.push({
        type: 'info',
        category: 'originality',
        message: alt ? `"${label}" — ${alt.toLowerCase()}` : `"${label}" is a common LinkedIn buzzword`,
      })
    }
  }

  // Low severity — only penalize if 3+ matches
  let lowMatches = 0
  for (const { pattern } of CLICHES_LOW) {
    if (pattern.test(fullText)) lowMatches++
  }
  if (lowMatches >= 3) {
    score -= lowMatches * 0.05
    issues.push({ type: 'info', category: 'originality', message: `${lowMatches} common filler phrases detected — try more original wording` })
  }

  // No clichés at all is worth a success
  if (issues.length === 0 && countWords(fullText) > 30) {
    issues.push({ type: 'success', category: 'originality', message: 'Content feels authentic — no clichés detected' })
  }

  return { score: Math.max(0.15, Math.min(score, 1)), issues }
}

// ─── Dynamic Suggestions Generator ───────────────────────────────────

type SuggestionEntry = {
  priority: number
  message: string
}

function generateSuggestions(
  hookResult: { score: number },
  lengthResult: { score: number },
  readabilityResult: { score: number },
  ctaResult: { score: number },
  structureResult: { score: number },
  originalityResult: { score: number },
  formattingResult: { score: number },
  hashtagResult: { score: number },
  fullContent: string,
  hook: string,
  allIssues: ContentQualityIssue[],
): string[] {
  const entries: SuggestionEntry[] = []
  const wordCount = countWords(fullContent)

  // Hook suggestions
  if (hookResult.score < 0.7) {
    if (!CONTAINS_NUMBER.test(hook)) {
      entries.push({ priority: 10, message: 'Try adding a specific number to your hook (e.g., "5 lessons I learned from...")' })
    } else if (!ALL_HOOK_PATTERNS.some((p) => p.test(hook))) {
      entries.push({ priority: 10, message: 'Start with a question, bold statement, or personal story to hook readers' })
    } else {
      entries.push({ priority: 15, message: 'Strengthen your hook with a question, number, or bold statement' })
    }
  }

  // Structure suggestions
  if (structureResult.score < 0.7 && wordCount > 100) {
    if (!fullContent.includes('\n\n')) {
      entries.push({ priority: 5, message: 'Press Enter twice between paragraphs to improve mobile readability' })
    } else if (!LIST_LINE_PATTERN.test(fullContent)) {
      entries.push({ priority: 12, message: 'Convert your key points into a numbered or bulleted list for easier scanning' })
    }
  }

  // Readability suggestions
  if (readabilityResult.score < 0.7) {
    entries.push({ priority: 14, message: 'Use shorter sentences and add line breaks between ideas' })
  }

  // Formatting suggestions
  if (formattingResult.score < 0.6 && wordCount > 80) {
    const emojis = fullContent.match(EMOJI_REGEX) || []
    if (emojis.length === 0) {
      entries.push({ priority: 18, message: 'Add 1-2 emojis as visual anchors to break up the text' })
    }
  }

  // CTA suggestions
  if (ctaResult.score < 0.7) {
    entries.push({ priority: 16, message: 'End with a clear call-to-action to boost engagement' })
  }

  // Length suggestions
  if (lengthResult.score < 0.7) {
    entries.push({ priority: 20, message: `Aim for 150-300 words for optimal LinkedIn engagement (currently ${wordCount})` })
  }

  // Originality — surface the first cliché alternative as a suggestion
  if (originalityResult.score < 0.8) {
    const clicheIssue = allIssues.find((i) => i.category === 'originality' && i.type === 'warning')
    if (clicheIssue) {
      entries.push({ priority: 8, message: clicheIssue.message })
    }
  }

  // Hashtag suggestions
  if (hashtagResult.score < 0.7) {
    const hookHasHashtags = extractHashtags(hook).length > 0
    if (hookHasHashtags) {
      entries.push({ priority: 11, message: 'Move your hashtags to the end of the post for a cleaner hook' })
    } else {
      entries.push({ priority: 22, message: 'Add 3-5 relevant hashtags at the end for better reach' })
    }
  }

  // Sort by priority (lower = more important), take top 3
  entries.sort((a, b) => a.priority - b.priority)
  return entries.slice(0, 3).map((e) => e.message)
}

// ─── Main Hook ────────────────────────────────────────────────────────

export type ContentQualityOptions = {
  hook: string
  content: string
  ctaType?: CTAType
  hasImage?: boolean
  selectedFramework?: { name: string } | null
}

export function useContentQuality(options: ContentQualityOptions): ContentQualityScore {
  const { hook, content, ctaType, hasImage = false } = options

  return useMemo(() => {
    const fullContent = `${hook}\n\n${content}`
    const wordCount = countWords(fullContent)
    const readTimeMinutes = Math.max(1, Math.ceil(wordCount / READING_SPEED_WPM))

    const hookResult = computeHookStrength(hook)
    const readabilityResult = computeReadability(content)
    const ctaResult = computeCtaClarity(ctaType, fullContent)
    const lengthResult = computeLengthOptimality(wordCount, hasImage)
    const structureResult = computeStructure(content)
    const hashtagResult = computeHashtagQuality(content, hook)
    const formattingResult = computeFormatting(fullContent)
    const originalityResult = computeOriginality(content, hook)

    const allIssues: ContentQualityIssue[] = [
      ...hookResult.issues,
      ...structureResult.issues,
      ...readabilityResult.issues,
      ...originalityResult.issues,
      ...formattingResult.issues,
      ...lengthResult.issues,
      ...ctaResult.issues,
      ...hashtagResult.issues,
    ]

    // Weighted average (8 dimensions)
    const overall =
      hookResult.score * 0.20 +
      lengthResult.score * 0.15 +
      readabilityResult.score * 0.15 +
      ctaResult.score * 0.10 +
      structureResult.score * 0.15 +
      originalityResult.score * 0.10 +
      formattingResult.score * 0.10 +
      hashtagResult.score * 0.05

    const suggestions = generateSuggestions(
      hookResult, lengthResult, readabilityResult, ctaResult,
      structureResult, originalityResult, formattingResult, hashtagResult,
      fullContent, hook, allIssues,
    )

    return {
      overall,
      hookStrength: hookResult.score,
      readability: readabilityResult.score,
      ctaClarity: ctaResult.score,
      lengthOptimality: lengthResult.score,
      structure: structureResult.score,
      hashtagQuality: hashtagResult.score,
      formatting: formattingResult.score,
      originality: originalityResult.score,
      wordCount,
      readTimeMinutes,
      issues: allIssues,
      suggestions,
    }
  }, [hook, content, ctaType, hasImage])
}
