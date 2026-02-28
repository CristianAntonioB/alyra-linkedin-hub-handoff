// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { supabase } from '@/lib/supabase'
import type { PostStatus } from '@/lib/types'

const STATUS_UPDATE_TIMEOUT_MS = 15000

interface StatusUpdateOptions {
  postId: string
  currentStatus: PostStatus
  newStatus: PostStatus
  // Kept for call-site compatibility; actor is derived from auth.uid() on the server.
  userId: string
  notes?: string
  /** Called immediately before the server request to enable optimistic UI */
  onOptimisticUpdate?: (newStatus: PostStatus) => void
  /** Called if the server request fails so the UI can revert */
  onRevert?: (previousStatus: PostStatus) => void
}

function timeoutAfter(ms: number, message: string): Promise<never> {
  return new Promise((_, reject) => {
    setTimeout(() => reject(new Error(message)), ms)
  })
}

export async function updatePostStatus({
  postId,
  currentStatus,
  newStatus,
  userId: _userId,
  notes,
  onOptimisticUpdate,
  onRevert,
}: StatusUpdateOptions) {
  // Apply optimistic update immediately
  onOptimisticUpdate?.(newStatus)
  void _userId

  // Server-side RPC performs the status update + history insert atomically.
  const statusUpdateRequest = supabase.rpc('transition_post_status', {
    p_post_id: postId,
    p_new_status: newStatus,
    p_notes: notes ?? null,
  })
  const statusUpdateTimeout = timeoutAfter(
    STATUS_UPDATE_TIMEOUT_MS,
    'Status update timed out. Please try again.'
  )
  const { data, error } = await Promise.race([statusUpdateRequest, statusUpdateTimeout])

  if (error) {
    onRevert?.(currentStatus)
    throw error
  }

  if (!data) {
    onRevert?.(currentStatus)
    throw new Error('Status update failed: no data returned.')
  }

  return data
}

export async function approvePost(postId: string, currentStatus: PostStatus, userId: string, notes?: string) {
  return updatePostStatus({
    postId,
    currentStatus,
    newStatus: 'Approved',
    userId,
    notes,
  })
}

export async function requestChanges(postId: string, currentStatus: PostStatus, userId: string, notes: string) {
  return updatePostStatus({
    postId,
    currentStatus,
    newStatus: 'Drafting',
    userId,
    notes,
  })
}

export async function moveToReview(postId: string, currentStatus: PostStatus, userId: string) {
  return updatePostStatus({
    postId,
    currentStatus,
    newStatus: 'Review',
    userId,
  })
}

export async function moveToScheduled(postId: string, currentStatus: PostStatus, userId: string) {
  return updatePostStatus({
    postId,
    currentStatus,
    newStatus: 'Scheduled',
    userId,
  })
}

export async function markAsPosted(postId: string, currentStatus: PostStatus, userId: string) {
  return updatePostStatus({
    postId,
    currentStatus,
    newStatus: 'Posted',
    userId,
  })
}

// Fetch status history for a post
export async function getStatusHistory(postId: string) {
  const { data, error } = await supabase
    .from('status_history')
    .select(`
      *,
      changed_by_profile:profiles(*)
    `)
    .eq('post_id', postId)
    .order('changed_at', { ascending: false })

  if (error) throw error
  return data
}
