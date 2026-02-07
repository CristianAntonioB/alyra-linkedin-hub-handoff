import { useMemo } from 'react'
import type { ContentQualityScore, ContentQualityIssue, CTAType } from '@/lib/types'

const WORD_COUNT_SWEET_SPOT = { min: 150, max: 300 }
const READING_SPEED_WPM = 200

// Hook patterns that tend to perform well on LinkedIn
const STRONG_HOOK_PATTERNS = [
  /^(?:I|We) (?:just|recently)/i,
  /^(?:Stop|Don't|Never|Avoid)/i,
  /^(?:Here's|Here is) (?:why|how|what)/i,
  /^(?:The|A) (?:secret|truth|reality|problem)/i,
  /^\d+ (?:ways|tips|reasons|things|mistakes|lessons)/i,
  /^(?:What if|Imagine|Picture this)/i,
  /\?$/, // ends with a question
  /^(?:Most|Nobody|Everyone)/i,
  /^(?:Unpopular opinion|Hot take|Controversial)/i,
]

function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length
}

function computeHookStrength(hook: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  if (!hook.trim()) {
    issues.push({ type: 'warning', category: 'hook', message: 'Add a hook to grab attention in the first line' })
    return { score: 0, issues }
  }

  let score = 0.4 // base score for having a hook

  // Length check: 5-15 words is ideal
  const hookWords = countWords(hook)
  if (hookWords >= 5 && hookWords <= 15) {
    score += 0.3
  } else if (hookWords < 5) {
    issues.push({ type: 'info', category: 'hook', message: 'Hook is very short — try to make it more specific' })
    score += 0.1
  } else {
    issues.push({ type: 'info', category: 'hook', message: 'Hook is long — shorter hooks tend to get more reads' })
    score += 0.15
  }

  // Pattern matching
  const matchesPattern = STRONG_HOOK_PATTERNS.some((p) => p.test(hook))
  if (matchesPattern) {
    score += 0.3
    issues.push({ type: 'success', category: 'hook', message: 'Hook uses a proven engagement pattern' })
  }

  return { score: Math.min(score, 1), issues }
}

function computeReadability(content: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []
  if (!content.trim()) return { score: 0, issues }

  const sentences = content.split(/[.!?]+/).filter((s) => s.trim().length > 0)
  const words = countWords(content)
  const avgSentenceLength = sentences.length > 0 ? words / sentences.length : 0

  let score = 0.5

  // Short sentences are better for LinkedIn (target: 10-20 words)
  if (avgSentenceLength <= 20) {
    score += 0.3
  } else if (avgSentenceLength <= 30) {
    score += 0.15
    issues.push({ type: 'info', category: 'readability', message: 'Consider breaking long sentences for easier scanning' })
  } else {
    issues.push({ type: 'warning', category: 'readability', message: 'Sentences are too long — aim for 10-20 words per sentence' })
  }

  // Line breaks / paragraphs (LinkedIn favors short paragraphs)
  const lines = content.split('\n').filter((l) => l.trim().length > 0)
  if (lines.length >= 3) {
    score += 0.2
  } else if (words > 50) {
    issues.push({ type: 'info', category: 'readability', message: 'Add line breaks to improve readability' })
  }

  return { score: Math.min(score, 1), issues }
}

function computeCtaClarity(ctaType: CTAType | undefined, content: string): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []

  if (!ctaType || ctaType === 'None') {
    issues.push({ type: 'info', category: 'cta', message: 'Posts with a clear CTA get 2-3x more engagement' })
    return { score: 0.3, issues }
  }

  let score = 0.6 // base score for having a CTA type selected

  // Check if content actually includes CTA-like language
  const ctaPatterns: Record<string, RegExp> = {
    Question: /\?/,
    DM: /(?:DM|message|reach out)/i,
    Comment: /(?:comment|share your|tell me|what do you think|thoughts\??)/i,
    Link: /(?:link|check out|visit|download|grab)/i,
    Poll: /(?:vote|poll|which one|option [A-D])/i,
  }

  const pattern = ctaPatterns[ctaType]
  if (pattern && pattern.test(content)) {
    score += 0.4
    issues.push({ type: 'success', category: 'cta', message: `Content includes ${ctaType.toLowerCase()}-style CTA language` })
  } else {
    issues.push({ type: 'info', category: 'cta', message: `Add explicit ${ctaType.toLowerCase()} language to reinforce your CTA` })
    score += 0.1
  }

  return { score: Math.min(score, 1), issues }
}

function computeLengthOptimality(wordCount: number): { score: number; issues: ContentQualityIssue[] } {
  const issues: ContentQualityIssue[] = []

  if (wordCount === 0) {
    issues.push({ type: 'warning', category: 'length', message: 'Add content to your post' })
    return { score: 0, issues }
  }

  if (wordCount < 50) {
    issues.push({ type: 'warning', category: 'length', message: 'Post is very short — aim for at least 150 words' })
    return { score: 0.2, issues }
  }

  if (wordCount >= WORD_COUNT_SWEET_SPOT.min && wordCount <= WORD_COUNT_SWEET_SPOT.max) {
    issues.push({ type: 'success', category: 'length', message: `${wordCount} words — perfect length for LinkedIn` })
    return { score: 1, issues }
  }

  if (wordCount < WORD_COUNT_SWEET_SPOT.min) {
    const ratio = wordCount / WORD_COUNT_SWEET_SPOT.min
    issues.push({ type: 'info', category: 'length', message: `${wordCount} words — consider expanding to ${WORD_COUNT_SWEET_SPOT.min}+ words` })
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

export function useContentQuality(
  hook: string,
  content: string,
  ctaType?: CTAType
): ContentQualityScore {
  return useMemo(() => {
    const fullContent = `${hook}\n\n${content}`
    const wordCount = countWords(fullContent)
    const readTimeMinutes = Math.max(1, Math.ceil(wordCount / READING_SPEED_WPM))

    const hookResult = computeHookStrength(hook)
    const readabilityResult = computeReadability(content)
    const ctaResult = computeCtaClarity(ctaType, fullContent)
    const lengthResult = computeLengthOptimality(wordCount)

    const allIssues: ContentQualityIssue[] = [
      ...hookResult.issues,
      ...lengthResult.issues,
      ...readabilityResult.issues,
      ...ctaResult.issues,
    ]

    // Weighted average: hook 30%, length 30%, readability 20%, CTA 20%
    const overall =
      hookResult.score * 0.3 +
      lengthResult.score * 0.3 +
      readabilityResult.score * 0.2 +
      ctaResult.score * 0.2

    // Generate top suggestions
    const suggestions: string[] = []
    if (hookResult.score < 0.7) suggestions.push('Strengthen your hook with a question, number, or bold statement')
    if (lengthResult.score < 0.7) suggestions.push('Aim for 150-300 words for optimal LinkedIn engagement')
    if (readabilityResult.score < 0.7) suggestions.push('Use shorter sentences and add line breaks between ideas')
    if (ctaResult.score < 0.7) suggestions.push('End with a clear call-to-action to boost engagement')
    if (wordCount > 0 && !fullContent.includes('\n')) suggestions.push('Break your content into short paragraphs for better readability')

    return {
      overall,
      hookStrength: hookResult.score,
      readability: readabilityResult.score,
      ctaClarity: ctaResult.score,
      lengthOptimality: lengthResult.score,
      wordCount,
      readTimeMinutes,
      issues: allIssues,
      suggestions: suggestions.slice(0, 3),
    }
  }, [hook, content, ctaType])
}
