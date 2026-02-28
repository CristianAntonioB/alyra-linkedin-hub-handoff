// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { serve } from 'https://deno.land/std@0.224.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { getCorsHeaders, handleCorsPreflightOrReject } from '../_shared/cors.ts'
import { createErrorResponse } from '../_shared/errors.ts'
import { checkRateLimit, createRateLimitResponse, RATE_LIMITS } from '../_shared/rateLimit.ts'

type AIAction = 'content' | 'hooks' | 'ctas' | 'repurpose' | 'extract_url' | 'chat' | 'analyze_voice'
type AIProvider = 'openai' | 'anthropic'

interface AIConfig {
  provider: AIProvider
  api_key_encrypted: string
  model_preference: string
  is_enabled: boolean
  web_research_enabled: boolean
}

interface ChatMessage {
  role: 'user' | 'assistant' | 'system'
  content: string
}

interface GenerateContentRequest {
  action: AIAction
  promptTemplate?: string
  variables?: Record<string, string>
  topic?: string
  pillar?: string
  ctaType?: string
  originalContent?: string
  targetFormat?: 'carousel' | 'video_script' | 'thread' | 'newsletter' | 'blog'
  count?: number
  url?: string
  kbContext?: string
  // Chat-specific fields
  messages?: ChatMessage[]
  systemContext?: string
  // Voice analysis fields
  posts?: Array<{ hook: string; content_body: string }>
  // Hook template fields
  hookTemplates?: string[]
  // Remix fields
  voiceContext?: string
  remixMode?: string
}

interface OpenAIResponse {
  id: string
  choices: Array<{
    message: {
      content: string
    }
  }>
  usage: {
    prompt_tokens: number
    completion_tokens: number
    total_tokens: number
  }
}

interface AnthropicResponse {
  id: string
  content: Array<{
    type: string
    text: string
  }>
  usage: {
    input_tokens: number
    output_tokens: number
  }
}

interface QuotaConsumeResult {
  within_quota: boolean
  used: number
  quota_limit: number
  remaining: number
}

interface UsageMetricPayload {
  profile_id: string
  provider: AIProvider
  model: string
  action: AIAction
  input_tokens: number
  output_tokens: number
  estimated_cost_cents: number
  metadata: Record<string, unknown>
}

const URL_FETCH_TIMEOUT_MS = 7000
const URL_MAX_REDIRECTS = 3
const URL_MAX_BYTES = 1_000_000
const USAGE_INSERT_RETRIES = 2

function jsonResponse(status: number, body: Record<string, unknown>, corsHeaders: Record<string, string>) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
    },
  })
}

function buildPrompt(template: string, variables: Record<string, string>): string {
  let prompt = template
  for (const [key, value] of Object.entries(variables)) {
    prompt = prompt.replace(new RegExp(`{{${key}}}`, 'g'), value)
  }
  return prompt
}

function getDefaultPromptForAction(action: AIAction, params: GenerateContentRequest): string {
  const contextSuffix = params.kbContext
    ? `\n\nAdditional context from the knowledge base:\n${params.kbContext}`
    : ''

  switch (action) {
    case 'hooks': {
      const hookTemplateContext = params.hookTemplates && params.hookTemplates.length > 0
        ? `\n\nDraw inspiration from these proven hook formulas (adapt them to the topic, do not copy verbatim):\n${params.hookTemplates.join('\n')}`
        : ''
      return `Generate ${params.count || 5} different attention-grabbing hooks for a LinkedIn post about "${params.topic}".
The content pillar is "${params.pillar}".
Each hook should be under 15 words and create curiosity or emotional resonance.
Return only the hooks, one per line, numbered 1-${params.count || 5}.${hookTemplateContext}${contextSuffix}`
    }

    case 'ctas':
      return `Generate ${params.count || 3} different calls-to-action for a LinkedIn post about "${params.topic}".
The CTA type should be "${params.ctaType}".
Make them specific, action-oriented, and compelling.
Return only the CTAs, one per line, numbered 1-${params.count || 3}.${contextSuffix}`

    case 'repurpose':
      return `Transform this LinkedIn post into a ${params.targetFormat} format:

Original post:
${params.originalContent}

${getFormatInstructions(params.targetFormat)}`

    case 'content':
    default: {
      const basePrompt = params.promptTemplate
        ? buildPrompt(params.promptTemplate, params.variables || {})
        : `Write a LinkedIn post about "${params.topic}" for the "${params.pillar}" content pillar.`
      return `${basePrompt}${contextSuffix}`
    }
  }
}

function getFormatInstructions(format: string | undefined): string {
  switch (format) {
    case 'carousel':
      return `Create a 6-8 slide carousel outline:
- Slide 1: Hook with a bold statement
- Slides 2-6: One key point per slide with supporting detail
- Final slide: Clear CTA
Format: "Slide N: [title] - [content]"`

    case 'video_script':
      return `Create a 60-second talking head video script:
- Hook (0-5s): Attention-grabbing opener
- Main points (5-45s): 2-3 key insights with examples
- CTA (45-60s): Clear next step
Write in conversational, spoken tone.`

    case 'thread':
      return `Create a Twitter/X thread of 5-7 tweets:
- Tweet 1: Hook that creates curiosity
- Tweets 2-5: One key point per tweet
- Final tweet: CTA + "Follow for more"
Each tweet must be under 280 characters.`

    case 'newsletter':
      return `Transform into a newsletter section:
- Compelling headline
- 2-3 paragraph body with insights
- Bullet points for key takeaways
- Soft CTA at the end`

    case 'blog':
      return `Transform into a blog post outline:
- SEO-friendly title
- Introduction hook
- 3-4 main sections with subheadings
- Conclusion with CTA
Include suggested word count per section.`

    default:
      return 'Repurpose this content in a clear, engaging format.'
  }
}

const DEFAULT_SYSTEM_PROMPT = 'You are a LinkedIn content expert helping create engaging professional content. Be concise, specific, and actionable. Never use em dashes (—) or en dashes (–). Use commas, periods, colons, or semicolons instead. Never use markdown bold (**text**) or italic (*text*) — LinkedIn does not render markdown. Write plain text only.'

const CHAT_SYSTEM_PROMPT = `You are a LinkedIn content strategist and writing partner. Your role is to help the user create compelling LinkedIn posts through collaborative conversation.

CRITICAL OUTPUT FORMAT RULES — always follow these when generating content:
- When you suggest hooks, you MUST put each hook on its own line prefixed with [HOOK]. Example:
  [HOOK] The biggest mistake founders make on LinkedIn
  [HOOK] I spent 3 years doing this wrong
- When you suggest CTAs, you MUST put each CTA on its own line prefixed with [CTA]. Example:
  [CTA] Drop a "yes" in the comments if you agree
- When you suggest hashtags, you MUST put each on its own line prefixed with [HASHTAG]. Example:
  [HASHTAG] #LinkedInMarketing
- When you suggest a full post draft, you MUST wrap it between [DRAFT] and [/DRAFT] markers on their own lines.
- The marker (e.g. [HOOK]) must be the FIRST thing on the line — no bullets, numbers, bold, or other prefixes before it.
- You may include conversational commentary before or after the marked items, but the items themselves must always use these exact markers.

FORMATTING RULES — LinkedIn does NOT render markdown:
- NEVER use markdown bold (**text**) or italic (*text*) in generated content. LinkedIn displays these as literal asterisks.
- Write plain text only. If emphasis is needed, rephrase for impact or use CAPS sparingly for a single word.
- Use bullet points (•) and numbered lists (1. 2. 3.) directly — these are plain text and render fine.

BEHAVIOR RULES:
- Be conversational and collaborative — this is a back-and-forth writing session
- Ask clarifying questions when the user's intent is vague
- Suggest specific angles, hooks, and frameworks proactively
- Keep suggestions concise and LinkedIn-optimized (under 3000 chars, strong hooks, clear CTAs)
- Be specific and actionable — avoid generic advice
- NEVER use em dashes (—) or en dashes (–) in any generated content. Use commas, periods, colons, or semicolons instead.`

async function callOpenAI(apiKey: string, model: string, prompt: string, systemPrompt: string = DEFAULT_SYSTEM_PROMPT): Promise<{ content: string; inputTokens: number; outputTokens: number }> {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'gpt-4.1-mini',
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: prompt },
      ],
      temperature: 0.7,
      max_tokens: 2000,
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`OpenAI API error: ${response.status} - ${errorBody}`)
  }

  const data = await response.json() as OpenAIResponse
  return {
    content: data.choices[0]?.message?.content || '',
    inputTokens: data.usage?.prompt_tokens || 0,
    outputTokens: data.usage?.completion_tokens || 0,
  }
}

async function callOpenAIChat(apiKey: string, model: string, systemPrompt: string, messages: ChatMessage[]): Promise<{ content: string; inputTokens: number; outputTokens: number }> {
  const openAIMessages = [
    { role: 'system' as const, content: systemPrompt },
    ...messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content })),
  ]

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'gpt-4.1-mini',
      messages: openAIMessages,
      temperature: 0.7,
      max_tokens: 2000,
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`OpenAI API error: ${response.status} - ${errorBody}`)
  }

  const data = await response.json() as OpenAIResponse
  return {
    content: data.choices[0]?.message?.content || '',
    inputTokens: data.usage?.prompt_tokens || 0,
    outputTokens: data.usage?.completion_tokens || 0,
  }
}

async function callAnthropic(apiKey: string, model: string, prompt: string, systemPrompt: string = DEFAULT_SYSTEM_PROMPT): Promise<{ content: string; inputTokens: number; outputTokens: number }> {
  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'claude-haiku-4-5-20251001',
      max_tokens: 2000,
      system: systemPrompt,
      messages: [{ role: 'user', content: prompt }],
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Anthropic API error: ${response.status} - ${errorBody}`)
  }

  const data = await response.json() as AnthropicResponse
  const textContent = data.content.find(c => c.type === 'text')
  return {
    content: textContent?.text || '',
    inputTokens: data.usage?.input_tokens || 0,
    outputTokens: data.usage?.output_tokens || 0,
  }
}

async function callAnthropicChat(apiKey: string, model: string, systemPrompt: string, messages: ChatMessage[]): Promise<{ content: string; inputTokens: number; outputTokens: number }> {
  const anthropicMessages = messages.map(m => ({ role: m.role as 'user' | 'assistant', content: m.content }))

  const response = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: model || 'claude-haiku-4-5-20251001',
      max_tokens: 2000,
      system: systemPrompt,
      messages: anthropicMessages,
    }),
  })

  if (!response.ok) {
    const errorBody = await response.text()
    throw new Error(`Anthropic API error: ${response.status} - ${errorBody}`)
  }

  const data = await response.json() as AnthropicResponse
  const textContent = data.content.find(c => c.type === 'text')
  return {
    content: textContent?.text || '',
    inputTokens: data.usage?.input_tokens || 0,
    outputTokens: data.usage?.output_tokens || 0,
  }
}

function estimateCostCents(provider: AIProvider, model: string, inputTokens: number, outputTokens: number): number {
  // Pricing per 1M tokens (approximate, in cents)
  const pricing: Record<string, { input: number; output: number }> = {
    // OpenAI — GPT-4.1 series
    'gpt-4.1': { input: 200, output: 800 },
    'gpt-4.1-mini': { input: 40, output: 160 },
    'gpt-4.1-nano': { input: 10, output: 40 },
    // OpenAI — GPT-4o series
    'gpt-4o': { input: 250, output: 1000 },
    'gpt-4o-mini': { input: 15, output: 60 },
    // OpenAI — Legacy (kept for historical cost tracking)
    'gpt-4-turbo': { input: 1000, output: 3000 },
    'gpt-3.5-turbo': { input: 50, output: 150 },
    // Anthropic
    'claude-haiku-4-5-20251001': { input: 80, output: 400 },
    'claude-sonnet-4-6': { input: 300, output: 1500 },
    'claude-sonnet-4-5-20250929': { input: 300, output: 1500 },
    'claude-opus-4-6': { input: 1500, output: 7500 },
  }

  const modelPricing = pricing[model] || (provider === 'openai' ? pricing['gpt-4.1-mini'] : pricing['claude-haiku-4-5-20251001'])
  const inputCost = (inputTokens / 1_000_000) * modelPricing.input
  const outputCost = (outputTokens / 1_000_000) * modelPricing.output
  return Math.ceil(inputCost + outputCost)
}

function parseArrayResponse(content: string, expectedCount: number): string[] {
  // Try to parse numbered list format: "1. item\n2. item"
  const lines = content.split('\n').filter(line => line.trim())
  const items: string[] = []

  for (const line of lines) {
    // Remove numbering like "1.", "1)", "- ", etc.
    const cleaned = line.replace(/^[\d]+[.)]\s*/, '').replace(/^[-*]\s*/, '').trim()
    if (cleaned) {
      items.push(cleaned)
    }
    if (items.length >= expectedCount) break
  }

  return items.length > 0 ? items : [content]
}

async function consumeAIQuota(supabaseAdmin: any, profileId: string): Promise<QuotaConsumeResult> {
  const { data, error } = await supabaseAdmin.rpc('check_and_consume_ai_quota', {
    p_profile_id: profileId,
    p_usage_at: new Date().toISOString(),
  })

  if (error) {
    throw new Error(`Failed to consume AI quota: ${error.message}`)
  }

  const row = Array.isArray(data) ? data[0] : data
  if (!row || typeof row.within_quota !== 'boolean') {
    throw new Error('Invalid AI quota response from server.')
  }

  return row as QuotaConsumeResult
}

async function insertUsageMetric(supabaseAdmin: any, payload: UsageMetricPayload): Promise<void> {
  let lastError: string | null = null

  for (let attempt = 1; attempt <= USAGE_INSERT_RETRIES; attempt += 1) {
    const { error } = await supabaseAdmin.from('ai_usage_metrics').insert(payload)
    if (!error) return

    lastError = error.message
    if (attempt < USAGE_INSERT_RETRIES) {
      await new Promise((resolve) => setTimeout(resolve, 150 * attempt))
    }
  }

  throw new Error(`Failed to persist AI usage metrics: ${lastError || 'unknown error'}`)
}

// ============================================
// LinkedIn Research via Tavily Search API
// ============================================

const TAVILY_API_URL = 'https://api.tavily.com/search'
const TAVILY_TIMEOUT_MS = 5000
const RESEARCH_MAX_RESULTS = 5
const RESEARCH_SNIPPET_MAX_CHARS = 400
const RESEARCH_MAX_SNIPPETS = 4

interface TavilySearchResult {
  title: string
  url: string
  content: string
  score: number
}

interface TavilyResponse {
  query: string
  results: TavilySearchResult[]
  response_time: number
}

interface CachedResearch {
  results: TavilySearchResult[]
  timestamp: number
}

const researchCache = new Map<string, CachedResearch>()
const CACHE_TTL_MS = 24 * 60 * 60 * 1000
const MAX_CACHE_ENTRIES = 200

const NON_RESEARCH_ACTIONS: AIAction[] = ['extract_url', 'analyze_voice']

function getCacheKey(action: string, topic: string): string {
  return `${action}:${topic.toLowerCase().trim().replace(/\s+/g, ' ')}`
}

function getCachedResearch(action: string, topic: string): TavilySearchResult[] | null {
  const key = getCacheKey(action, topic)
  const cached = researchCache.get(key)
  if (!cached) return null
  if (Date.now() - cached.timestamp > CACHE_TTL_MS) {
    researchCache.delete(key)
    return null
  }
  return cached.results
}

function setCachedResearch(action: string, topic: string, results: TavilySearchResult[]): void {
  if (researchCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = researchCache.keys().next().value
    if (oldestKey) researchCache.delete(oldestKey)
  }
  researchCache.set(getCacheKey(action, topic), { results, timestamp: Date.now() })
}

async function searchTavily(apiKey: string, query: string): Promise<TavilySearchResult[]> {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), TAVILY_TIMEOUT_MS)

  try {
    const response = await fetch(TAVILY_API_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        api_key: apiKey,
        query,
        search_depth: 'basic',
        max_results: RESEARCH_MAX_RESULTS,
        include_answer: false,
        include_raw_content: false,
        include_images: false,
      }),
      signal: controller.signal,
    })

    if (!response.ok) {
      console.warn(`[ai-generate] Tavily search failed: ${response.status}`)
      return []
    }

    const data = await response.json() as TavilyResponse
    return data.results || []
  } catch (err) {
    console.warn(`[ai-generate] Tavily search error: ${err instanceof Error ? err.message : 'unknown'}`)
    return []
  } finally {
    clearTimeout(timeout)
  }
}

function buildResearchQuery(action: string, topic: string, pillar?: string, ctaType?: string): string {
  const t = topic.substring(0, 100)

  switch (action) {
    case 'hooks':
      return `LinkedIn post hooks high engagement "${t}" opening lines best performing`
    case 'ctas':
      return `LinkedIn call to action ${ctaType || 'engagement'} "${t}" best practices high engagement`
    case 'repurpose':
      return `LinkedIn content repurposing best practices multi-format "${t}"`
    default:
      return `LinkedIn post "${t}" ${pillar || ''} high engagement proven patterns structure`.trim()
  }
}

function formatResearchContext(results: TavilySearchResult[]): string {
  if (results.length === 0) return ''

  const snippets = results
    .filter(r => r.content && r.score > 0.3)
    .slice(0, RESEARCH_MAX_SNIPPETS)
    .map((r, i) => `${i + 1}. ${r.title}\n${r.content.substring(0, RESEARCH_SNIPPET_MAX_CHARS).trim()}`)
    .join('\n\n')

  if (!snippets) return ''

  return `LINKEDIN CONTENT RESEARCH (live web search results; use as pattern inspiration, NEVER copy verbatim):
The following are recent findings about high-performing LinkedIn content patterns relevant to this request. Extract structural patterns, engagement strategies, and proven approaches. Do NOT plagiarize or reproduce any text directly.

${snippets}

END RESEARCH CONTEXT`
}

async function performResearch(
  action: AIAction,
  topic: string,
  tavilyApiKey: string,
  supabaseAdmin: any,
  profileId: string,
  pillar?: string,
  ctaType?: string,
): Promise<string> {
  if (NON_RESEARCH_ACTIONS.includes(action)) return ''
  if (!topic.trim()) return ''

  const cached = getCachedResearch(action, topic)
  if (cached) return formatResearchContext(cached)

  const query = buildResearchQuery(action, topic, pillar, ctaType)
  const results = await searchTavily(tavilyApiKey, query)

  // Log the Tavily API call for usage tracking (fire-and-forget)
  try {
    await supabaseAdmin.rpc('increment_tavily_usage', { p_profile_id: profileId })
  } catch (err) {
    console.warn('[ai-generate] Failed to log Tavily usage:', err)
  }

  setCachedResearch(action, topic, results)
  return formatResearchContext(results)
}

// ============================================
// SSRF Protection Utilities
// ============================================

function parseIPv4(hostname: string): number[] | null {
  const parts = hostname.split('.')
  if (parts.length !== 4) return null
  const octets = parts.map((part) => Number(part))
  if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) return null
  return octets
}

function isDisallowedIPv4(hostname: string): boolean {
  const octets = parseIPv4(hostname)
  if (!octets) return false

  const [a, b, c, d] = octets
  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    a >= 224 ||
    (a === 100 && b >= 64 && b <= 127) ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 0 && (c === 0 || c === 2)) ||
    (a === 192 && b === 88 && c === 99) ||
    (a === 192 && b === 168) ||
    (a === 198 && (b === 18 || b === 19)) ||
    (a === 198 && b === 51 && c === 100) ||
    (a === 203 && b === 0 && c === 113) ||
    (a === 255 && b === 255 && c === 255 && d === 255)
  )
}

function isDisallowedIPv6(hostname: string): boolean {
  const value = hostname.toLowerCase()

  if (value === '::' || value === '::1' || value.startsWith('ff')) return true
  if (value.startsWith('fc') || value.startsWith('fd')) return true
  if (/^fe[89ab]/.test(value)) return true
  if (value.startsWith('2001:db8')) return true

  if (value.startsWith('::ffff:')) {
    const mappedIPv4 = value.slice('::ffff:'.length)
    if (isDisallowedIPv4(mappedIPv4)) return true
  }

  return false
}

function isDisallowedHostname(hostname: string): boolean {
  const value = hostname.toLowerCase()
  return (
    value === 'localhost' ||
    value.endsWith('.localhost') ||
    value.endsWith('.local') ||
    value.endsWith('.internal') ||
    value === 'metadata.google.internal'
  )
}

async function resolveHostAddresses(hostname: string): Promise<string[]> {
  if (parseIPv4(hostname) || hostname.includes(':')) {
    return [hostname]
  }

  const denoWithResolve = Deno as unknown as {
    resolveDns?: (query: string, recordType: 'A' | 'AAAA') => Promise<string[]>
  }
  if (!denoWithResolve.resolveDns) {
    throw new Error('DNS resolution is unavailable in this runtime.')
  }

  const [aRecords, aaaaRecords] = await Promise.all([
    denoWithResolve.resolveDns(hostname, 'A').catch(() => [] as string[]),
    denoWithResolve.resolveDns(hostname, 'AAAA').catch(() => [] as string[]),
  ])

  return [...new Set([...aRecords, ...aaaaRecords])]
}

async function assertSafeOutboundUrl(rawUrl: string): Promise<URL> {
  let parsed: URL

  try {
    parsed = new URL(rawUrl)
  } catch {
    throw new Error('Invalid URL format.')
  }

  if (parsed.protocol !== 'https:') {
    throw new Error('Only HTTPS URLs are allowed.')
  }
  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed.')
  }
  if (parsed.port && parsed.port !== '443') {
    throw new Error('Only standard HTTPS port 443 is allowed.')
  }
  if (isDisallowedHostname(parsed.hostname)) {
    throw new Error('Hostname is not allowed.')
  }

  const addresses = await resolveHostAddresses(parsed.hostname)
  if (addresses.length === 0) {
    throw new Error('Could not resolve URL hostname.')
  }

  for (const address of addresses) {
    if (isDisallowedIPv4(address) || isDisallowedIPv6(address)) {
      throw new Error('Resolved address is in a private or reserved network range.')
    }
  }

  return parsed
}

async function readResponseTextWithLimit(response: Response, maxBytes: number): Promise<string> {
  if (!response.body) {
    const text = await response.text()
    if (new TextEncoder().encode(text).length > maxBytes) {
      throw new Error('Response body exceeded size limit.')
    }
    return text
  }

  const reader = response.body.getReader()
  const chunks: Uint8Array[] = []
  let totalBytes = 0
  let doneReading = false

  while (!doneReading) {
    const { done, value } = await reader.read()
    doneReading = done
    if (doneReading) break
    if (!value) continue

    totalBytes += value.byteLength
    if (totalBytes > maxBytes) {
      throw new Error('Response body exceeded size limit.')
    }
    chunks.push(value)
  }

  const merged = new Uint8Array(totalBytes)
  let offset = 0
  for (const chunk of chunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }

  return new TextDecoder().decode(merged)
}

async function fetchUrlContentSafely(initialUrl: string): Promise<string> {
  let currentUrl = initialUrl

  for (let redirectCount = 0; redirectCount <= URL_MAX_REDIRECTS; redirectCount += 1) {
    const safeUrl = await assertSafeOutboundUrl(currentUrl)
    const controller = new AbortController()
    const timeout = setTimeout(() => controller.abort(), URL_FETCH_TIMEOUT_MS)

    try {
      const response = await fetch(safeUrl.toString(), {
        signal: controller.signal,
        redirect: 'manual',
        headers: { 'User-Agent': 'Alyra-LinkedIn-Hub/1.0' },
      })

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get('location')
        if (!location) {
          throw new Error('Redirect response did not include a location header.')
        }
        if (redirectCount === URL_MAX_REDIRECTS) {
          throw new Error('Too many redirects while fetching URL content.')
        }
        currentUrl = new URL(location, safeUrl).toString()
        continue
      }

      if (!response.ok) {
        throw new Error(`Failed to fetch URL: ${response.status}`)
      }

      return await readResponseTextWithLimit(response, URL_MAX_BYTES)
    } finally {
      clearTimeout(timeout)
    }
  }

  throw new Error('URL fetch failed after redirects.')
}

async function extractURLContent(url: string): Promise<string> {
  try {
    const html = await fetchUrlContentSafely(url)
    return html
      .replace(/<script[^>]*>[\s\S]*?<\/script>/gi, '')
      .replace(/<style[^>]*>[\s\S]*?<\/style>/gi, '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
      .substring(0, 3000)
  } catch (err) {
    const reason = err instanceof Error ? err.message : 'Unknown error'
    console.warn(`[ai-generate] URL extraction rejected for "${url}": ${reason}`)
    throw new Error(`URL extraction failed: ${reason}`)
  }
}

serve(async (req) => {
  // Handle CORS preflight and origin validation
  const corsCheck = handleCorsPreflightOrReject(req)
  if (corsCheck) return corsCheck

  const origin = req.headers.get('Origin')
  const corsHeaders = getCorsHeaders(origin)

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY')
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')
    const authHeader = req.headers.get('Authorization')

    if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
      return jsonResponse(500, { success: false, error: 'Supabase environment is missing server credentials.' }, corsHeaders)
    }
    if (!authHeader) {
      return jsonResponse(401, { success: false, error: 'Missing authorization header.' }, corsHeaders)
    }

    const supabaseUser = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } },
    })
    const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey)

    const { data: userData, error: userError } = await supabaseUser.auth.getUser()
    if (userError || !userData.user) {
      return jsonResponse(401, { success: false, error: 'Unauthorized request.' }, corsHeaders)
    }

    const profileId = userData.user.id

    // Rate limiting (AI generation is resource-intensive)
    const rateLimitResult = checkRateLimit(profileId, RATE_LIMITS['ai-generate'])
    if (!rateLimitResult.allowed) {
      return createRateLimitResponse(rateLimitResult.resetAt, corsHeaders)
    }

    const body = await req.json().catch(() => ({})) as GenerateContentRequest
    const { action } = body

    if (!action || !['content', 'hooks', 'ctas', 'repurpose', 'extract_url', 'chat', 'analyze_voice'].includes(action)) {
      return jsonResponse(400, { success: false, error: 'Invalid or missing action. Must be one of: content, hooks, ctas, repurpose, extract_url, chat, analyze_voice' }, corsHeaders)
    }
    if (action === 'extract_url' && !body.url) {
      return jsonResponse(400, { success: false, error: 'URL is required for extract_url action' }, corsHeaders)
    }
    if (action === 'chat' && (!body.messages || !Array.isArray(body.messages) || body.messages.length === 0)) {
      return jsonResponse(400, { success: false, error: 'Messages array is required for chat action' }, corsHeaders)
    }
    if (action === 'analyze_voice' && (!body.posts || !Array.isArray(body.posts) || body.posts.length === 0)) {
      return jsonResponse(400, { success: false, error: 'Posts array is required for analyze_voice action' }, corsHeaders)
    }

    // Fetch AI configuration
    const { data: config, error: configError } = await supabaseAdmin
      .from('ai_generation_config')
      .select('provider, api_key_encrypted, model_preference, is_enabled, web_research_enabled')
      .limit(1)
      .single()

    if (configError || !config) {
      return jsonResponse(400, { success: false, error: 'AI is not configured. Please set up your AI provider in Settings.' }, corsHeaders)
    }

    const aiConfig = config as AIConfig
    if (!aiConfig.is_enabled || !aiConfig.api_key_encrypted) {
      return jsonResponse(400, { success: false, error: 'AI is not enabled or API key is missing. Please configure in Settings.' }, corsHeaders)
    }

    if (aiConfig.provider !== 'openai' && aiConfig.provider !== 'anthropic') {
      return jsonResponse(400, { success: false, error: 'Invalid AI provider. Must be openai or anthropic.' }, corsHeaders)
    }

    // LinkedIn research via Tavily (transparent to client)
    const tavilyApiKey = Deno.env.get('TAVILY_API_KEY') || ''
    const researchEnabled = aiConfig.web_research_enabled !== false && !!tavilyApiKey

    // Handle extract_url action separately
    if (action === 'extract_url') {
      const targetUrl = body.url as string
      const urlText = await extractURLContent(targetUrl)
      const summaryPrompt = `Summarize the following webpage content for use as context when writing a LinkedIn post. Focus on the key ideas, data points, and quotable insights. Be concise (200-300 words max):\n\n${urlText}`

      const quota = await consumeAIQuota(supabaseAdmin, profileId)
      if (!quota.within_quota) {
        return jsonResponse(429, {
          success: false,
          error: 'Monthly AI generation quota exceeded. Please wait until next month or increase your quota.',
          quota: {
            used: quota.used,
            limit: quota.quota_limit,
            remaining: quota.remaining,
          },
        }, corsHeaders)
      }

      let urlResult: { content: string; inputTokens: number; outputTokens: number }
      if (aiConfig.provider === 'openai') {
        urlResult = await callOpenAI(aiConfig.api_key_encrypted, aiConfig.model_preference, summaryPrompt)
      } else {
        urlResult = await callAnthropic(aiConfig.api_key_encrypted, aiConfig.model_preference, summaryPrompt)
      }

      const urlCostCents = estimateCostCents(aiConfig.provider, aiConfig.model_preference, urlResult.inputTokens, urlResult.outputTokens)

      await insertUsageMetric(supabaseAdmin, {
        profile_id: profileId,
        provider: aiConfig.provider,
        model: aiConfig.model_preference,
        action,
        input_tokens: urlResult.inputTokens,
        output_tokens: urlResult.outputTokens,
        estimated_cost_cents: urlCostCents,
        metadata: { url: targetUrl },
      })

      return jsonResponse(200, {
        success: true,
        content: urlResult.content,
        usage: {
          inputTokens: urlResult.inputTokens,
          outputTokens: urlResult.outputTokens,
          estimatedCostCents: urlCostCents,
        },
      }, corsHeaders)
    }

    // Handle chat action — multi-turn conversation
    if (action === 'chat') {
      const chatMessages = body.messages as ChatMessage[]

      // Perform LinkedIn research for chat (extract topic from systemContext)
      let chatResearch = ''
      if (researchEnabled) {
        const chatTopic = body.systemContext?.match(/TOPIC:\s*(.+)/)?.[1]?.trim() || body.topic || ''
        chatResearch = await performResearch('chat', chatTopic, tavilyApiKey, supabaseAdmin, profileId, body.pillar, body.ctaType)
      }

      const systemPromptParts = [CHAT_SYSTEM_PROMPT]
      if (body.systemContext) systemPromptParts.push(body.systemContext)
      if (chatResearch) systemPromptParts.push(chatResearch)
      const systemPrompt = systemPromptParts.join('\n\n')

      const quota = await consumeAIQuota(supabaseAdmin, profileId)
      if (!quota.within_quota) {
        return jsonResponse(429, {
          success: false,
          error: 'Monthly AI generation quota exceeded. Please wait until next month or increase your quota.',
          quota: {
            used: quota.used,
            limit: quota.quota_limit,
            remaining: quota.remaining,
          },
        }, corsHeaders)
      }

      let chatResult: { content: string; inputTokens: number; outputTokens: number }
      if (aiConfig.provider === 'openai') {
        chatResult = await callOpenAIChat(aiConfig.api_key_encrypted, aiConfig.model_preference, systemPrompt, chatMessages)
      } else {
        chatResult = await callAnthropicChat(aiConfig.api_key_encrypted, aiConfig.model_preference, systemPrompt, chatMessages)
      }

      const chatCost = estimateCostCents(aiConfig.provider, aiConfig.model_preference, chatResult.inputTokens, chatResult.outputTokens)

      await insertUsageMetric(supabaseAdmin, {
        profile_id: profileId,
        provider: aiConfig.provider,
        model: aiConfig.model_preference,
        action: 'chat',
        input_tokens: chatResult.inputTokens,
        output_tokens: chatResult.outputTokens,
        estimated_cost_cents: chatCost,
        metadata: { messageCount: chatMessages.length, researchUsed: !!chatResearch },
      })

      return jsonResponse(200, {
        success: true,
        content: chatResult.content,
        usage: {
          inputTokens: chatResult.inputTokens,
          outputTokens: chatResult.outputTokens,
          estimatedCostCents: chatCost,
        },
      }, corsHeaders)
    }

    // Handle analyze_voice action — extract writing voice from past posts
    if (action === 'analyze_voice') {
      const sourcePosts = body.posts as Array<{ hook: string; content_body: string }>
      const postsText = sourcePosts
        .map((p: { hook: string; content_body: string }, i: number) => `Post ${i + 1}:\n${p.hook || ''}\n${p.content_body || ''}`)
        .join('\n\n---\n\n')

      const voicePrompt = `Analyze the following LinkedIn posts written by the same person. Extract their writing voice profile as a JSON object with these fields:
- summary: 2-3 sentence description of their overall writing voice
- tone: array of 3-5 tone descriptors (e.g., "direct", "conversational", "authoritative")
- sentence_style: { avg_length: "short"|"medium"|"long", variety: "low"|"medium"|"high", uses_fragments: boolean }
- formatting: { uses_emojis: boolean, uses_bullet_points: boolean, uses_line_breaks_for_emphasis: boolean, paragraph_length: "1-2 sentences"|"2-3 sentences"|"3+ sentences" }
- vocabulary: { preferred_words: array of 10-15 frequently used terms, avoided_words: array, technical_level: "low"|"moderate"|"high" }
- hook_style: description of how they typically open posts
- cta_style: description of how they typically close posts
- signature_patterns: array of 3-5 notable patterns unique to their writing

Posts to analyze:
${postsText}

Return ONLY the JSON object, no additional text.`

      const quota = await consumeAIQuota(supabaseAdmin, profileId)
      if (!quota.within_quota) {
        return jsonResponse(429, {
          success: false,
          error: 'Monthly AI generation quota exceeded. Please wait until next month or increase your quota.',
          quota: {
            used: quota.used,
            limit: quota.quota_limit,
            remaining: quota.remaining,
          },
        }, corsHeaders)
      }

      let voiceResult: { content: string; inputTokens: number; outputTokens: number }
      if (aiConfig.provider === 'openai') {
        voiceResult = await callOpenAI(aiConfig.api_key_encrypted, aiConfig.model_preference, voicePrompt)
      } else {
        voiceResult = await callAnthropic(aiConfig.api_key_encrypted, aiConfig.model_preference, voicePrompt)
      }

      const voiceCost = estimateCostCents(aiConfig.provider, aiConfig.model_preference, voiceResult.inputTokens, voiceResult.outputTokens)

      await insertUsageMetric(supabaseAdmin, {
        profile_id: profileId,
        provider: aiConfig.provider,
        model: aiConfig.model_preference,
        action: 'analyze_voice',
        input_tokens: voiceResult.inputTokens,
        output_tokens: voiceResult.outputTokens,
        estimated_cost_cents: voiceCost,
        metadata: { postsCount: sourcePosts.length },
      })

      return jsonResponse(200, {
        success: true,
        content: voiceResult.content,
        usage: {
          inputTokens: voiceResult.inputTokens,
          outputTokens: voiceResult.outputTokens,
          estimatedCostCents: voiceCost,
        },
      }, corsHeaders)
    }

    // Build the prompt
    const prompt = getDefaultPromptForAction(action, body)

    // Perform LinkedIn research for direct actions
    let directResearch = ''
    if (researchEnabled && body.topic) {
      directResearch = await performResearch(action, body.topic, tavilyApiKey, supabaseAdmin, profileId, body.pillar, body.ctaType)
    }

    // Build system prompt with optional voice context and research
    const directPromptParts = [DEFAULT_SYSTEM_PROMPT]
    if (body.voiceContext) directPromptParts.push(body.voiceContext)
    if (directResearch) directPromptParts.push(directResearch)
    const systemPrompt = directPromptParts.join('\n\n')

    const quota = await consumeAIQuota(supabaseAdmin, profileId)
    if (!quota.within_quota) {
      return jsonResponse(429, {
        success: false,
        error: 'Monthly AI generation quota exceeded. Please wait until next month or increase your quota.',
        quota: {
          used: quota.used,
          limit: quota.quota_limit,
          remaining: quota.remaining,
        },
      }, corsHeaders)
    }

    // Call the appropriate AI provider
    let result: { content: string; inputTokens: number; outputTokens: number }

    if (aiConfig.provider === 'openai') {
      result = await callOpenAI(aiConfig.api_key_encrypted, aiConfig.model_preference, prompt, systemPrompt)
    } else {
      result = await callAnthropic(aiConfig.api_key_encrypted, aiConfig.model_preference, prompt, systemPrompt)
    }

    // Log usage metrics
    const costCents = estimateCostCents(aiConfig.provider, aiConfig.model_preference, result.inputTokens, result.outputTokens)

    await insertUsageMetric(supabaseAdmin, {
      profile_id: profileId,
      provider: aiConfig.provider,
      model: aiConfig.model_preference,
      action,
      input_tokens: result.inputTokens,
      output_tokens: result.outputTokens,
      estimated_cost_cents: costCents,
      metadata: {
        topic: body.topic,
        pillar: body.pillar,
        targetFormat: body.targetFormat,
        researchUsed: !!directResearch,
        ...(body.remixMode ? { remixMode: body.remixMode } : {}),
      },
    })

    // Format response based on action type
    if (action === 'hooks' || action === 'ctas') {
      const items = parseArrayResponse(result.content, body.count || (action === 'hooks' ? 5 : 3))
      return jsonResponse(200, {
        success: true,
        items,
        usage: {
          inputTokens: result.inputTokens,
          outputTokens: result.outputTokens,
          estimatedCostCents: costCents,
        },
      }, corsHeaders)
    }

    return jsonResponse(200, {
      success: true,
      content: result.content,
      usage: {
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
        estimatedCostCents: costCents,
      },
    }, corsHeaders)

  } catch (error) {
    return createErrorResponse(500, error, corsHeaders)
  }
})
