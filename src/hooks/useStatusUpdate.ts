import { supabase } from '@/lib/supabase'
import type { Database, PostStatus } from '@/lib/types'

interface StatusUpdateOptions {
  postId: string
  currentStatus: PostStatus
  newStatus: PostStatus
  userId: string
  notes?: string
  /** Called immediately before the server request to enable optimistic UI */
  onOptimisticUpdate?: (newStatus: PostStatus) => void
  /** Called if the server request fails so the UI can revert */
  onRevert?: (previousStatus: PostStatus) => void
}

type PostUpdatePayload = Database['public']['Tables']['posts']['Update']
type StatusHistoryInsertPayload = Database['public']['Tables']['status_history']['Insert']

export async function updatePostStatus({
  postId,
  currentStatus,
  newStatus,
  userId,
  notes,
  onOptimisticUpdate,
  onRevert,
}: StatusUpdateOptions) {
  // Apply optimistic update immediately
  onOptimisticUpdate?.(newStatus)

  // Update the post status
  const updateData: PostUpdatePayload = {
    status: newStatus,
  }

  // If approving, set approval metadata
  if (newStatus === 'Approved') {
    updateData.approved_by = userId
    updateData.approved_at = new Date().toISOString()
  }

  // Clear approval metadata when reverting to pre-approval status
  if (['Planned', 'Drafting', 'Review'].includes(newStatus)) {
    updateData.approved_by = null
    updateData.approved_at = null
  }

  // If requesting changes (back to Drafting), add notes
  if (notes) {
    updateData.notes = notes
  }

  const { data, error } = await supabase
    .from('posts')
    .update(updateData)
    .eq('id', postId)
    .select()
    .single()

  if (error) {
    onRevert?.(currentStatus)
    throw error
  }

  // Log the status change in history
  const statusEntry: StatusHistoryInsertPayload = {
    post_id: postId,
    previous_status: currentStatus,
    new_status: newStatus,
    changed_by: userId,
    notes: notes || null,
  }

  const { error: historyError } = await supabase.from('status_history').insert(statusEntry)
  if (historyError) {
    console.error('Failed to log status history:', historyError)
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
