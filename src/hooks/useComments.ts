// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import type { PostCommentWithAuthor, NotificationPrefs } from '@/lib/types'

/** Parse @[Name](userId) patterns from comment body, return deduplicated user IDs */
function parseMentions(body: string): string[] {
  const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g
  const userIds: string[] = []
  let match
  while ((match = mentionRegex.exec(body)) !== null) {
    userIds.push(match[2])
  }
  return [...new Set(userIds)]
}

export function useComments(postId: string) {
  const [comments, setComments] = useState<PostCommentWithAuthor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const hasFetchedRef = useRef(false)

  const fetchComments = useCallback(async () => {
    if (!hasFetchedRef.current) {
      setLoading(true)
    }
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('post_comments')
      .select('*, author:profiles(*)')
      .eq('post_id', postId)
      .order('created_at', { ascending: true })

    if (fetchError) {
      setError(fetchError.message)
      setComments([])
    } else {
      setComments(data as PostCommentWithAuthor[])
    }
    setLoading(false)
    hasFetchedRef.current = true
  }, [postId])

  useEffect(() => {
    fetchComments()
  }, [fetchComments])

  // Realtime subscription for live comment updates (debounced to prevent network thrashing)
  const debounceTimerRef = useRef<ReturnType<typeof setTimeout>>()
  useEffect(() => {
    const channel = supabase
      .channel(`post-comments-${postId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'post_comments',
          filter: `post_id=eq.${postId}`,
        },
        () => {
          clearTimeout(debounceTimerRef.current)
          debounceTimerRef.current = setTimeout(() => {
            fetchComments()
          }, 500)
        }
      )
      .subscribe()

    return () => {
      clearTimeout(debounceTimerRef.current)
      supabase.removeChannel(channel)
    }
  }, [postId, fetchComments])

  const addComment = useCallback(async (body: string, parentCommentId: string | null = null) => {
    const { data } = await supabase.auth.getUser()
    if (!data?.user) throw new Error('Not authenticated')
    const user = data.user

    const { error: insertError } = await supabase
      .from('post_comments')
      .insert({
        post_id: postId,
        author_id: user.id,
        parent_comment_id: parentCommentId,
        body,
      })

    if (insertError) throw insertError

    // Send mention notifications (fire-and-forget, don't block the UI)
    const mentionedUserIds = parseMentions(body)
    if (mentionedUserIds.length > 0) {
      const recipientIds = mentionedUserIds.filter((id) => id !== user.id)
      if (recipientIds.length > 0) {
        // Fetch author name + post topic + recipient prefs in parallel
        const [authorResult, postResult, recipientResult] = await Promise.all([
          supabase.from('profiles').select('name').eq('id', user.id).single(),
          supabase.from('posts').select('topic').eq('id', postId).single(),
          supabase.from('profiles').select('id, notification_prefs').in('id', recipientIds),
        ])

        const authorName = authorResult.data?.name ?? 'Someone'
        const postTopic = postResult.data?.topic ?? 'a post'

        // Respect notification preferences
        const eligible = (recipientResult.data ?? []).filter((p) => {
          const prefs = (p.notification_prefs ?? {}) as NotificationPrefs
          return !prefs.mute_all && prefs.mention !== false
        })

        if (eligible.length > 0) {
          const notifications = eligible.map((recipient) => ({
            recipient_id: recipient.id,
            type: 'mention' as const,
            entity_type: 'post' as const,
            entity_id: postId,
            message: `${authorName} mentioned you in a comment on "${postTopic}"`,
          }))
          await supabase.from('notifications').insert(notifications)
        }
      }
    }

    await fetchComments()
  }, [postId, fetchComments])

  const deleteComment = useCallback(async (commentId: string) => {
    const { error: deleteError } = await supabase
      .from('post_comments')
      .delete()
      .eq('id', commentId)

    if (deleteError) throw deleteError

    await fetchComments()
  }, [fetchComments])

  return { comments, loading, error, addComment, deleteComment, refetch: fetchComments }
}
