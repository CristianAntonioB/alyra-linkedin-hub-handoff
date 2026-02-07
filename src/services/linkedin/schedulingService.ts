/**
 * LinkedIn Post Scheduling Service (Phase 5 + Phase 22 Retry)
 *
 * Publishing operations run server-side via edge functions to keep OAuth tokens
 * out of the frontend runtime.
 * Phase 22: Critical calls wrapped with retry logic.
 */

import { supabase } from '@/lib/supabase'
import { withRetry } from '@/lib/retry'

export interface ScheduledPostResult {
  postId: string
  success: boolean
  linkedInUrn?: string
  error?: string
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

/**
 * Process all scheduled posts owned by the current user that are ready to publish.
 */
export async function processScheduledPosts(): Promise<ProcessScheduledPostsResult> {
  const { data, error } = await supabase.functions.invoke<LinkedInActionResponse<ProcessScheduledPostsResult>>(
    'linkedin-actions',
    {
      body: {
        action: 'process_scheduled',
      },
    }
  )

  if (error) {
    return {
      processed: 0,
      succeeded: 0,
      failed: 1,
      results: [
        {
          postId: 'unknown',
          success: false,
          error: error.message,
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
    const { data, error } = await supabase.functions.invoke<LinkedInActionResponse<ScheduledPostResult>>(
      'linkedin-actions',
      {
        body: {
          action: 'publish_now',
          postId,
        },
      }
    )

    if (error) {
      throw new Error(error.message)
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

/**
 * Enable auto-scheduling for a post.
 */
export async function enableAutoSchedule(postId: string): Promise<boolean> {
  const { error } = await supabase
    .from('posts')
    .update({
      auto_schedule_enabled: true,
      status: 'Scheduled',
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
