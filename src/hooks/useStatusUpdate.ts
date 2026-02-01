import { supabase } from '@/lib/supabase'
import type { PostStatus } from '@/lib/types'

interface StatusUpdateOptions {
  postId: string
  currentStatus: PostStatus
  newStatus: PostStatus
  userId: string
  notes?: string
}

export async function updatePostStatus({
  postId,
  currentStatus,
  newStatus,
  userId,
  notes,
}: StatusUpdateOptions) {
  // Update the post status
  const updateData: Record<string, unknown> = {
    status: newStatus,
  }

  // If approving, set approval metadata
  if (newStatus === 'Approved') {
    updateData.approved_by = userId
    updateData.approved_at = new Date().toISOString()
  }

  // If requesting changes (back to Drafting), add notes
  if (notes) {
    updateData.notes = notes
  }

  const { data, error } = await supabase
    .from('posts')
    .update(updateData as any)
    .eq('id', postId)
    .select()
    .single()

  if (error) throw error

  // Log the status change in history
  await supabase.from('status_history').insert({
    post_id: postId,
    previous_status: currentStatus,
    new_status: newStatus,
    changed_by: userId,
    notes: notes || null,
  } as any)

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
