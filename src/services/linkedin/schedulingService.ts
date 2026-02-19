/**
 * LinkedIn Post Scheduling Service (Phase 5 + Phase 22 Retry)
 *
 * Publishing operations run server-side via edge functions to keep OAuth tokens
 * out of the frontend runtime.
 * Phase 22: Critical calls wrapped with retry logic.
 */

import { supabase } from '@/lib/supabase'
import { withRetry } from '@/lib/retry'

const EDGE_INVOKE_TIMEOUT_MS = 20000

export interface ScheduledPostResult {
  postId: string
  success: boolean
  linkedInUrn?: string
  error?: string
  imageIncluded?: boolean
  imageError?: string
  statusTransitioned?: boolean
}

export interface ProcessScheduledPostsResult {
  processed: number
  succeeded: number
  failed: number
  results: ScheduledPostResult[]
}

interface LinkedInActionResponse<T> {
  success?: boolean
  result?: T
  error?: string
}

function timeoutAfter(ms: number, message: string): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(message)), ms)
  })
}

function isJwtError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const msg = String((error as { message?: string }).message || '')
  if (/Invalid JWT|JWT expired/i.test(msg)) return true

  // FunctionsHttpError stores the real error in .context (a Response).
  // Checking .status is synchronous and does NOT consume the body.
  const ctx = (error as { context?: unknown }).context
  if (ctx && typeof (ctx as Response).status === 'number') {
    return (ctx as Response).status === 401
  }
  return false
}

async function invokeOnce<T>(
  body: Record<string, unknown>,
  accessToken?: string
): Promise<{ data: LinkedInActionResponse<T> | null; error: unknown }> {
  // Pass the token explicitly so we never rely on the client's stale cache.
  const headers = accessToken ? { Authorization: `Bearer ${accessToken}` } : undefined
  return Promise.race([
    supabase.functions.invoke<LinkedInActionResponse<T>>('linkedin-actions', { body, headers }),
    timeoutAfter(EDGE_INVOKE_TIMEOUT_MS, 'LinkedIn request timed out. Please try again.'),
  ])
}

/**
 * Return a guaranteed-fresh access token, refreshing proactively when the
 * cached session is expired or about to expire (30 s buffer).
 */
async function getFreshAccessToken(): Promise<{ accessToken?: string; error?: string }> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    const { data, error } = await supabase.auth.refreshSession()
    if (error || !data.session) return { error: 'Session expired. Please sign in again.' }
    return { accessToken: data.session.access_token }
  }
  const expiresAt = (session.expires_at ?? 0) * 1000
  if (expiresAt > 0 && expiresAt - 30_000 < Date.now()) {
    const { data, error } = await supabase.auth.refreshSession()
    if (error || !data.session) return { error: 'Session expired. Please sign in again.' }
    return { accessToken: data.session.access_token }
  }
  return { accessToken: session.access_token }
}

async function invokeLinkedInAction<T>(
  body: Record<string, unknown>
): Promise<{ data: LinkedInActionResponse<T> | null; error: unknown }> {
  // Layer 1: get a fresh token (proactive refresh when stale)
  const pre = await getFreshAccessToken()
  if (pre.error) return { data: null, error: new Error(pre.error) }

  const result = await invokeOnce<T>(body, pre.accessToken)

  // Layer 2: reactive 401 fallback — force refresh and pass the new token explicitly
  if (result.error && isJwtError(result.error)) {
    const { data: refreshData, error: refreshError } = await supabase.auth.refreshSession()
    if (refreshError || !refreshData.session) {
      return { data: null, error: new Error('Session expired. Please sign in again.') }
    }
    return invokeOnce<T>(body, refreshData.session.access_token)
  }

  return result
}

/**
 * Process all scheduled posts owned by the current user that are ready to publish.
 */
export async function processScheduledPosts(): Promise<ProcessScheduledPostsResult> {
  let invokeResult: { data: LinkedInActionResponse<ProcessScheduledPostsResult> | null; error: unknown }
  try {
    invokeResult = await invokeLinkedInAction<ProcessScheduledPostsResult>({
      action: 'process_scheduled',
    })
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Failed to process scheduled posts'
    return {
      processed: 0,
      succeeded: 0,
      failed: 1,
      results: [
        {
          postId: 'unknown',
          success: false,
          error: msg,
        },
      ],
    }
  }

  const { data, error } = invokeResult

  if (error) {
    const { extractEdgeFunctionError } = await import('@/services/edgeFunctionErrors')
    const msg = await extractEdgeFunctionError(error as { message?: string; context?: unknown }, 'Failed to process scheduled posts')
    return {
      processed: 0,
      succeeded: 0,
      failed: 1,
      results: [
        {
          postId: 'unknown',
          success: false,
          error: msg,
        },
      ],
    }
  }

  if (!data?.success || !data.result) {
    return {
      processed: 0,
      succeeded: 0,
      failed: 1,
      results: [
        {
          postId: 'unknown',
          success: false,
          error: data?.error || 'Failed to process scheduled posts',
        },
      ],
    }
  }

  return data.result
}

/**
 * Publish a single post immediately to LinkedIn.
 * Phase 22: Wrapped with retry (2 attempts) for network resilience.
 */
export async function publishPostNow(postId: string): Promise<ScheduledPostResult> {
  return withRetry(async () => {
    const { data, error } = await invokeLinkedInAction<ScheduledPostResult>({
      action: 'publish_now',
      postId,
    })

    if (error) {
      const { extractEdgeFunctionError } = await import('@/services/edgeFunctionErrors')
      const msg = await extractEdgeFunctionError(error as { message?: string; context?: unknown }, 'Failed to publish to LinkedIn')
      throw new Error(msg)
    }

    if (!data?.success || !data.result) {
      throw new Error(data?.error || 'Failed to publish to LinkedIn')
    }

    return data.result
  }, { maxRetries: 2, backoff: 1000 }).catch((err) => ({
    postId,
    success: false,
    error: err instanceof Error ? err.message : 'Publish failed after retries',
  }))
}

export interface DeleteFromLinkedInResult {
  success: boolean
  linkedInDeleted: boolean
  error?: string
}

/**
 * Delete a post from LinkedIn via the edge function.
 * Wrapped with retry (2 attempts) for network resilience.
 */
export async function deletePostFromLinkedIn(postId: string): Promise<DeleteFromLinkedInResult> {
  return withRetry(async () => {
    const { data, error } = await invokeLinkedInAction<DeleteFromLinkedInResult>({
      action: 'delete_post',
      postId,
    })

    if (error) {
      const { extractEdgeFunctionError } = await import('@/services/edgeFunctionErrors')
      const msg = await extractEdgeFunctionError(error as { message?: string; context?: unknown }, 'Failed to delete from LinkedIn')
      throw new Error(msg)
    }

    if (!data?.success || !data.result) {
      throw new Error(data?.error || 'Failed to delete from LinkedIn')
    }

    return {
      success: true,
      linkedInDeleted: data.result.linkedInDeleted,
      error: data.result.error,
    }
  }, { maxRetries: 2, backoff: 1000 }).catch((err) => ({
    success: false,
    linkedInDeleted: false,
    error: err instanceof Error ? err.message : 'LinkedIn delete failed after retries',
  }))
}

/**
 * Enable auto-scheduling for a post.
 */
export async function enableAutoSchedule(postId: string): Promise<boolean> {
  const { error } = await supabase
    .from('posts')
    .update({
      auto_schedule_enabled: true,
    })
    .eq('id', postId)

  if (error) {
    console.error('Failed to enable auto-schedule:', error)
    return false
  }

  return true
}

/**
 * Disable auto-scheduling for a post.
 */
export async function disableAutoSchedule(postId: string): Promise<boolean> {
  const { error } = await supabase
    .from('posts')
    .update({
      auto_schedule_enabled: false,
    })
    .eq('id', postId)

  if (error) {
    console.error('Failed to disable auto-schedule:', error)
    return false
  }

  return true
}
