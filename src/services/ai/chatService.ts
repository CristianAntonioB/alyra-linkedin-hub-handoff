// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * AI Chat Service (Phase 28)
 *
 * Manages conversational AI writing sessions — sending messages, loading
 * history, building system context, and extracting applicable content
 * (drafts, hooks, CTAs) from AI responses.
 */

import { supabase } from '@/lib/supabase'
import { withRetry } from '@/lib/retry'
import { invokeEdgeFunctionWithAuth } from '@/lib/freshToken'
import { checkAIQuota } from './aiService'
import { convertMarkdownToUnicode } from '@/lib/unicodeFormatting'
import type { AIChatMessage, AIChatRole, KnowledgeBaseItem, VoiceProfileData, PostFrameworkSection } from '@/lib/types'

// ============================================
// Types
// ============================================

export interface ChatContext {
  topic: string
  pillarName: string
  postTypeName: string
  ctaType: string
  frameworkName?: string
  frameworkStructure?: PostFrameworkSection[]
  kbItems?: KnowledgeBaseItem[]
  voiceProfile?: VoiceProfileData | null
  existingHook?: string
  existingContent?: string
}

export type ExpectedContentFormat = 'hooks' | 'ctas' | 'hashtags' | 'draft' | null

export interface ExtractedContent {
  drafts: string[]
  hooks: string[]
  ctas: string[]
  hashtags: string[]
  /** Message text with all extracted markers/blocks removed and blank lines collapsed */
  displayText: string
}

interface ChatEdgeFunctionResponse {
  success: boolean
  content: string
  error?: string
  usage: {
    inputTokens: number
    outputTokens: number
    estimatedCostCents: number
  }
}

// ============================================
// System Context Builder
// ============================================

export function buildSystemContext(ctx: ChatContext): string {
  const parts: string[] = []

  if (ctx.topic) parts.push(`TOPIC: ${ctx.topic}`)
  if (ctx.pillarName) parts.push(`CONTENT PILLAR: ${ctx.pillarName}`)
  if (ctx.postTypeName) parts.push(`POST TYPE: ${ctx.postTypeName}`)
  if (ctx.ctaType) parts.push(`CTA TYPE: ${ctx.ctaType}`)

  if (ctx.frameworkName && ctx.frameworkStructure) {
    const sections = ctx.frameworkStructure
      .map(s => `  - ${s.section}: ${s.placeholder} (${s.guidance})`)
      .join('\n')
    parts.push(`FRAMEWORK: ${ctx.frameworkName}\nStructure the post using this framework:\n${sections}`)
  }

  if (ctx.existingHook) parts.push(`CURRENT HOOK:\n${ctx.existingHook}`)
  if (ctx.existingContent) parts.push(`CURRENT CONTENT:\n${ctx.existingContent.substring(0, 2000)}`)

  if (ctx.kbItems && ctx.kbItems.length > 0) {
    const kbText = ctx.kbItems
      .map(item => item.content_text || '')
      .filter(Boolean)
      .join('\n\n---\n\n')
      .substring(0, 12000)
    if (kbText) parts.push(`KNOWLEDGE BASE CONTEXT:\n${kbText}`)
  }

  if (ctx.voiceProfile) {
    parts.push(`VOICE PROFILE — Write in the following style to match the user's authentic voice:
${ctx.voiceProfile.summary}
Tone: ${ctx.voiceProfile.tone.join(', ')}
Sentence style: ${ctx.voiceProfile.sentence_style.avg_length} sentences, ${ctx.voiceProfile.sentence_style.variety} variety${ctx.voiceProfile.sentence_style.uses_fragments ? ', uses fragments' : ''}
Formatting: ${ctx.voiceProfile.formatting.uses_bullet_points ? 'uses bullet points' : 'no bullet points'}, ${ctx.voiceProfile.formatting.uses_line_breaks_for_emphasis ? 'uses line breaks for emphasis' : 'dense paragraphs'}, paragraph length: ${ctx.voiceProfile.formatting.paragraph_length}
Vocabulary: prefer words like ${ctx.voiceProfile.vocabulary.preferred_words.slice(0, 10).join(', ')}; technical level: ${ctx.voiceProfile.vocabulary.technical_level}
Hook style: ${ctx.voiceProfile.hook_style}
CTA style: ${ctx.voiceProfile.cta_style}`)
  }

  return parts.join('\n\n')
}

// ============================================
// Chat Message Persistence
// ============================================

export async function saveChatMessage(
  profileId: string,
  sessionId: string,
  postId: string | null,
  role: AIChatRole,
  content: string,
  metadata?: Record<string, unknown>
): Promise<AIChatMessage | null> {
  const { data, error } = await supabase
    .from('ai_chat_messages')
    .insert({
      profile_id: profileId,
      session_id: sessionId,
      post_id: postId,
      role,
      content,
      metadata: metadata || {},
    })
    .select()
    .single()

  if (error) {
    console.error('Failed to save chat message:', error.message)
    return null
  }

  return data
}

export async function loadChatHistory(sessionId: string): Promise<AIChatMessage[]> {
  const { data, error } = await supabase
    .from('ai_chat_messages')
    .select('*')
    .eq('session_id', sessionId)
    .order('created_at', { ascending: true })

  if (error) {
    console.error('Failed to load chat history:', error.message)
    return []
  }

  return data || []
}

export async function deleteChatMessage(messageId: string): Promise<boolean> {
  const { error } = await supabase
    .from('ai_chat_messages')
    .delete()
    .eq('id', messageId)

  if (error) {
    console.error('Failed to delete chat message:', error.message)
    return false
  }
  return true
}

export async function linkChatSessionToPost(sessionId: string, postId: string): Promise<void> {
  // Update all messages in this session to reference the post
  await supabase
    .from('ai_chat_messages')
    .update({ post_id: postId })
    .eq('session_id', sessionId)

  // Update the post with the session ID
  await supabase
    .from('posts')
    .update({ ai_chat_session_id: sessionId })
    .eq('id', postId)
}

// ============================================
// Chat Message Sending
// ============================================

export async function sendChatMessage(
  profileId: string,
  _sessionId: string,
  _postId: string | null,
  messages: Array<{ role: AIChatRole; content: string }>,
  context: ChatContext
): Promise<{ content: string; usage: { inputTokens: number; outputTokens: number; estimatedCostCents: number } }> {
  // Check quota before calling
  const quotaStatus = await checkAIQuota(profileId)
  if (!quotaStatus.withinQuota) {
    throw new Error('Monthly AI generation quota exceeded. Please wait until next month or upgrade your quota.')
  }

  const systemContext = buildSystemContext(context)

  // Only send user and assistant messages to the edge function
  const chatMessages = messages
    .filter(m => m.role === 'user' || m.role === 'assistant')
    .map(m => ({ role: m.role, content: m.content }))

  return withRetry(async () => {
    const { data, error } = await invokeEdgeFunctionWithAuth('ai-generate', {
      body: {
        action: 'chat',
        messages: chatMessages,
        systemContext,
      },
    })

    if (error) {
      const { extractEdgeFunctionError } = await import('@/services/edgeFunctionErrors')
      const msg = await extractEdgeFunctionError(error, 'AI chat failed')
      throw new Error(msg)
    }

    const result = data as ChatEdgeFunctionResponse
    if (!result?.success) {
      throw new Error(result?.error || 'AI chat returned an unexpected response')
    }

    return {
      content: result.content,
      usage: result.usage,
    }
  }, { maxRetries: 2, backoff: 1000 })
}

// ============================================
// Content Extraction from AI Responses
// ============================================

/**
 * Try to extract marker content from a line, tolerating common AI deviations:
 * numbered prefixes (1. [HOOK]), bullets (- [HOOK]), markdown bold (**[HOOK]**),
 * trailing colons ([HOOK]:), and case variations.
 */
function extractMarkerContent(line: string, marker: string): string | null {
  const pattern = new RegExp(
    `^[\\s\\d.\\-\\*\\)]*\\*{0,2}\\[${marker}\\]\\*{0,2}[:\\s]*(.+)`,
    'i'
  )
  const m = line.match(pattern)
  return m ? m[1].trim() : null
}

/**
 * Fallback: extract items from a numbered or bulleted list when markers are
 * absent. Skips lines over 120 chars to avoid matching prose paragraphs.
 */
function extractNumberedList(text: string): string[] {
  const items: string[] = []
  for (const line of text.split('\n')) {
    const trimmed = line.trim()
    const m = trimmed.match(/^(?:[\d]+[.)]\s*|[-*]\s+)(.+)/)
    if (m) {
      const item = m[1].trim()
        .replace(/^\*\*(.+)\*\*$/, '$1')   // strip wrapping bold
        .replace(/^[""\u201C]|[""\u201D]$/g, '') // strip wrapping quotes
        .trim()
      if (item && item.length < 120) items.push(item)
    }
  }
  return items
}

/**
 * Fallback: extract hashtags by finding #word patterns in the text.
 */
function extractHashtagList(text: string): string[] {
  const tags: string[] = []
  const tagRegex = /#[A-Za-z]\w{1,50}/g
  let m: RegExpExecArray | null
  while ((m = tagRegex.exec(text)) !== null) {
    if (!tags.includes(m[0])) tags.push(m[0])
  }
  return tags
}

export function extractApplicableContent(
  assistantMessage: string,
  expectedFormat?: ExpectedContentFormat
): ExtractedContent {
  const drafts: string[] = []
  const hooks: string[] = []
  const ctas: string[] = []
  const hashtags: string[] = []
  const extractedLineIndices = new Set<number>()

  // Extract [DRAFT]...[/DRAFT] blocks
  const draftRegex = /\[DRAFT\]\s*([\s\S]*?)\s*\[\/DRAFT\]/g
  let match: RegExpExecArray | null
  while ((match = draftRegex.exec(assistantMessage)) !== null) {
    const draft = match[1].trim()
    if (draft) drafts.push(draft)
  }

  // Extract [HOOK], [CTA], [HASHTAG] lines with lenient matching
  const lines = assistantMessage.split('\n')
  for (let i = 0; i < lines.length; i++) {
    const hookText = extractMarkerContent(lines[i], 'HOOK')
    if (hookText) { hooks.push(hookText); extractedLineIndices.add(i); continue }

    const ctaText = extractMarkerContent(lines[i], 'CTA')
    if (ctaText) { ctas.push(ctaText); extractedLineIndices.add(i); continue }

    const hashtagText = extractMarkerContent(lines[i], 'HASHTAG')
    if (hashtagText) { hashtags.push(hashtagText); extractedLineIndices.add(i); continue }
  }

  // Fallback extraction when markers were not found but a format was expected
  if (expectedFormat === 'hooks' && hooks.length === 0) {
    hooks.push(...extractNumberedList(assistantMessage))
  }
  if (expectedFormat === 'ctas' && ctas.length === 0) {
    ctas.push(...extractNumberedList(assistantMessage))
  }
  if (expectedFormat === 'hashtags' && hashtags.length === 0) {
    hashtags.push(...extractHashtagList(assistantMessage))
  }

  // Build display text: remove DRAFT blocks and extracted marker lines,
  // then collapse 3+ consecutive newlines into 2
  let displayText = assistantMessage
    .replace(/\[DRAFT\]\s*[\s\S]*?\s*\[\/DRAFT\]/g, '')
  const displayLines = displayText.split('\n')
  displayText = displayLines
    .filter((_, i) => !extractedLineIndices.has(i))
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim()

  return {
    drafts: drafts.map(d => convertMarkdownToUnicode(d)),
    hooks: hooks.map(h => convertMarkdownToUnicode(h)),
    ctas: ctas.map(c => convertMarkdownToUnicode(c)),
    hashtags,
    displayText: convertMarkdownToUnicode(displayText),
  }
}
