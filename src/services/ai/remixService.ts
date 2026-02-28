// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Remix Service — Inspiration Link post generation
 *
 * Transforms content from an inspiration URL into new LinkedIn posts
 * using 5 different remix modes, with voice profile and KB context injection.
 */

import { callAIEdgeFunction, type GenerateContentResult, type AIUsageMetrics } from './aiService'

// ============================================
// Types
// ============================================

export type RemixMode =
  | 'inspired_original'
  | 'voice_rewrite'
  | 'contrarian_take'
  | 'expand_deep_dive'
  | 'hook_remix'

export interface RemixModeInfo {
  id: RemixMode
  label: string
  description: string
  icon: string
}

export const REMIX_MODES: RemixModeInfo[] = [
  {
    id: 'inspired_original',
    label: 'Inspired Original',
    description: 'New post using this theme + your knowledge',
    icon: 'Lightbulb',
  },
  {
    id: 'voice_rewrite',
    label: 'Voice Rewrite',
    description: 'Same message in your brand voice',
    icon: 'Mic',
  },
  {
    id: 'contrarian_take',
    label: 'Contrarian Take',
    description: 'Alternative perspective on the same topic',
    icon: 'ArrowLeftRight',
  },
  {
    id: 'expand_deep_dive',
    label: 'Expand & Deep Dive',
    description: 'Pick one point and go deep',
    icon: 'Microscope',
  },
  {
    id: 'hook_remix',
    label: 'Hook Remix',
    description: 'Same message, different hook style',
    icon: 'Zap',
  },
]

// ============================================
// Prompt Builders
// ============================================

export function buildRemixPrompt(
  mode: RemixMode,
  urlContext: string,
  topic?: string,
  kbContext?: string
): string {
  const kbSuffix = kbContext
    ? `\n\nAdditional context from the user's knowledge base:\n${kbContext}`
    : ''
  const topicHint = topic ? `\n\nThe user wants to focus on: ${topic}` : ''
  const footer = '\n\nWrite the complete LinkedIn post. Put the hook on the first line, then the body.'

  switch (mode) {
    case 'inspired_original':
      return `You are given a summary of a LinkedIn post that inspired the user. Create a completely NEW and ORIGINAL LinkedIn post that:
- Uses the same general theme or topic as the source
- Brings in fresh perspectives, unique insights, or personal experience
- Does NOT copy or closely paraphrase the original
- Includes a strong hook as the first line
- Has an engaging body with clear value
- Ends with a relevant CTA

Source post summary:
${urlContext}${kbSuffix}${topicHint}${footer}`

    case 'voice_rewrite':
      return `You are given a summary of a LinkedIn post. Rewrite the SAME core message and key points, but entirely in the user's authentic brand voice. Maintain the original structure and arguments but transform the language, tone, and style to match the user's voice.

Source post summary:
${urlContext}${kbSuffix}${footer} Keep the same message but make it sound authentically like the user.`

    case 'contrarian_take':
      return `You are given a summary of a LinkedIn post. Write a new LinkedIn post that presents an OPPOSITE or ALTERNATIVE perspective on the same topic. The contrarian take should:
- Challenge the original post's main thesis or assumptions
- Provide compelling reasoning for the alternative view
- Be respectful and thoughtful (not inflammatory)
- Include specific examples or evidence supporting the contrarian position
- Have a strong hook that signals the unconventional perspective

Source post summary:
${urlContext}${kbSuffix}${footer}`

    case 'expand_deep_dive':
      return `You are given a summary of a LinkedIn post. Identify the SINGLE most interesting or under-explored point from the source, then write a comprehensive LinkedIn post that:
- Goes much deeper into that one specific point
- Adds nuance, examples, frameworks, or data
- Provides actionable takeaways the reader can implement
- Is substantially more detailed than the source
- Has a hook that promises depth and specificity

Source post summary:
${urlContext}${kbSuffix}${topicHint}${footer}`

    case 'hook_remix':
      return `You are given a summary of a LinkedIn post. Write a new version of the SAME core message but with a completely DIFFERENT hook style. The new hook should use a different persuasion technique than the original. Examples of hook techniques:
- Bold contrarian statement
- Surprising statistic
- Personal story opener
- Direct question
- "I used to think X, now I think Y"
- List promise ("5 things I learned from...")

Source post summary:
${urlContext}${kbSuffix}${footer} The hook should feel dramatically different from the original while the body stays true to the same message.`
  }
}

// ============================================
// Generation
// ============================================

export async function generateRemixContent(params: {
  urlContext: string
  remixMode: RemixMode
  topic?: string
  voiceContext?: string
  kbContext?: string
}): Promise<GenerateContentResult> {
  const prompt = buildRemixPrompt(
    params.remixMode,
    params.urlContext,
    params.topic,
    params.kbContext
  )

  const result = await callAIEdgeFunction<{
    success: boolean
    content: string
    usage: AIUsageMetrics
  }>({
    action: 'content',
    promptTemplate: prompt,
    variables: {},
    ...(params.voiceContext ? { voiceContext: params.voiceContext } : {}),
    remixMode: params.remixMode,
  })

  return { content: result.content, usage: result.usage }
}
