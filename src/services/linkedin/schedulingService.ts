/**
 * LinkedIn Post Scheduling Service (Phase 5)
 *
 * Publishing operations run server-side via edge functions to keep OAuth tokens
 * out of the frontend runtime.
 */

import { supabase } from '@/lib/supabase'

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
 */
export async function publishPostNow(postId: string): Promise<ScheduledPostResult> {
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
    return {
      postId,
      success: false,
      error: error.message,
    }
  }

  if (!data?.success || !data.result) {
    return {
      postId,
      success: false,
      error: data?.error || 'Failed to publish to LinkedIn',
    }
  }

  return data.result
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
