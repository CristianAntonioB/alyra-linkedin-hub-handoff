import { useState, useEffect, useCallback, useRef } from 'react'
import { supabase } from '@/lib/supabase'
import type { PostCommentWithAuthor } from '@/lib/types'

export function useComments(postId: string) {
  const [comments, setComments] = useState<PostCommentWithAuthor[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchComments = useCallback(async () => {
    setLoading(true)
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
  }, [postId])

  const deleteComment = useCallback(async (commentId: string) => {
    const { error: deleteError } = await supabase
      .from('post_comments')
      .delete()
      .eq('id', commentId)

    if (deleteError) throw deleteError
  }, [])

  return { comments, loading, error, addComment, deleteComment, refetch: fetchComments }
}
