// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useCallback, useRef, type ReactNode } from 'react'
import { MessageCircle, Send, Trash2, Reply, X } from 'lucide-react'
import { useComments } from '@/hooks/useComments'
import { useAuth } from '@/hooks/useAuth'
import { MentionTextarea, type MentionEntry } from '@/components/common/MentionTextarea'
import type { PostCommentWithAuthor } from '@/lib/types'
import { formatDistanceToNow } from 'date-fns'

interface PostCommentsProps {
  postId: string
}

export function PostComments({ postId }: PostCommentsProps) {
  const { comments, loading, addComment, deleteComment } = useComments(postId)
  const { profile } = useAuth()
  const [newComment, setNewComment] = useState('')
  const [replyingTo, setReplyingTo] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const mentionsRef = useRef<Map<string, string>>(new Map())

  const topLevel = comments.filter((c) => !c.parent_comment_id).reverse()

  const handleMentionSelect = useCallback((member: MentionEntry) => {
    mentionsRef.current.set(member.name, member.id)
  }, [])

  const handleSubmit = async () => {
    let body = newComment.trim()
    if (!body || submitting) return

    // Convert @Name display text to @[Name](id) storage format
    mentionsRef.current.forEach((id, name) => {
      body = body.split(`@${name}`).join(`@[${name}](${id})`)
    })

    setSubmitting(true)
    try {
      await addComment(body, replyingTo)
      setNewComment('')
      setReplyingTo(null)
      mentionsRef.current.clear()
    } catch (err) {
      console.error('Failed to post comment:', err)
    } finally {
      setSubmitting(false)
    }
  }

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
      e.preventDefault()
      handleSubmit()
    }
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="h-4 w-32 animate-pulse bg-gray-200 rounded" />
      </div>
    )
  }

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-6">
      <h3 className="flex items-center gap-2 text-lg font-medium text-gray-900 mb-4">
        <MessageCircle className="h-5 w-5 text-primary-600" />
        Comments
        {comments.length > 0 && (
          <span className="text-sm font-normal text-gray-500">({comments.length})</span>
        )}
      </h3>

      {/* Comment input */}
      <div className="mb-4 space-y-2">
        {replyingTo && (
          <div className="flex items-center gap-2 text-xs text-primary-600 bg-primary-50 px-3 py-1 rounded-lg">
            <Reply className="h-3 w-3" />
            <span>
              Replying to{' '}
              <span className="font-medium">
                {comments.find((c) => c.id === replyingTo)?.author.name}
              </span>
            </span>
            <button
              onClick={() => setReplyingTo(null)}
              className="ml-auto text-gray-400 hover:text-gray-600"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
        <div className="flex gap-2">
          <MentionTextarea
            value={newComment}
            onChange={setNewComment}
            onMentionSelect={handleMentionSelect}
            onKeyDown={handleKeyDown}
            rows={2}
            placeholder={replyingTo ? 'Write a reply...' : 'Add a comment... (@ to mention)'}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm resize-none"
          />
          <button
            onClick={handleSubmit}
            disabled={!newComment.trim() || submitting}
            className="self-end px-3 py-2 bg-primary-600 text-white rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Send className="h-4 w-4" />
          </button>
        </div>
        <p className="text-xs text-gray-400">Ctrl+Enter to submit</p>
      </div>

      {/* Comment thread */}
      {topLevel.length === 0 ? (
        <p className="text-sm text-gray-500 italic">No comments yet.</p>
      ) : (
        <div className="space-y-4">
          {topLevel.map((comment) => (
            <CommentThread
              key={comment.id}
              comment={comment}
              replies={comments.filter((c) => c.parent_comment_id === comment.id)}
              currentUserId={profile?.id}
              onReply={() => setReplyingTo(comment.id)}
              onDelete={deleteComment}
            />
          ))}
        </div>
      )}
    </div>
  )
}

interface CommentThreadProps {
  comment: PostCommentWithAuthor
  replies: PostCommentWithAuthor[]
  currentUserId: string | undefined
  onReply: () => void
  onDelete: (id: string) => void
}

function CommentThread({ comment, replies, currentUserId, onReply, onDelete }: CommentThreadProps) {
  return (
    <div>
      <CommentBubble
        comment={comment}
        isOwn={comment.author_id === currentUserId}
        onReply={onReply}
        onDelete={onDelete}
      />
      {replies.length > 0 && (
        <div className="ml-6 mt-2 border-l-2 border-gray-200 pl-4 space-y-2">
          {replies.map((reply) => (
            <CommentBubble
              key={reply.id}
              comment={reply}
              isOwn={reply.author_id === currentUserId}
              onDelete={onDelete}
            />
          ))}
        </div>
      )}
    </div>
  )
}

/** Renders comment body with @mentions styled as highlighted spans */
function renderCommentBody(body: string): ReactNode {
  const mentionRegex = /@\[([^\]]+)\]\(([^)]+)\)/g
  const parts: ReactNode[] = []
  let lastIndex = 0
  let match

  while ((match = mentionRegex.exec(body)) !== null) {
    if (match.index > lastIndex) {
      parts.push(body.slice(lastIndex, match.index))
    }
    parts.push(
      <span
        key={match.index}
        className="inline px-1 py-0.5 rounded bg-primary-50 text-primary-700 font-medium"
      >
        @{match[1]}
      </span>,
    )
    lastIndex = match.index + match[0].length
  }

  if (lastIndex < body.length) {
    parts.push(body.slice(lastIndex))
  }

  return parts.length > 0 ? parts : body
}

interface CommentBubbleProps {
  comment: PostCommentWithAuthor
  isOwn: boolean
  onReply?: () => void
  onDelete: (id: string) => void
}

function CommentBubble({ comment, isOwn, onReply, onDelete }: CommentBubbleProps) {
  const [confirmDelete, setConfirmDelete] = useState(false)

  return (
    <div className="flex gap-3">
      <div className="h-8 w-8 rounded-full bg-primary-100 flex items-center justify-center flex-shrink-0">
        <span className="text-xs font-medium text-primary-700">
          {comment.author.name.charAt(0).toUpperCase()}
        </span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-medium text-gray-900">{comment.author.name}</span>
          <span className="text-xs text-gray-400">
            {formatDistanceToNow(new Date(comment.created_at), { addSuffix: true })}
          </span>
        </div>
        <p className="text-sm text-gray-700 mt-0.5">{renderCommentBody(comment.body)}</p>
        <div className="flex items-center gap-3 mt-1">
          {onReply && (
            <button
              onClick={onReply}
              className="flex items-center gap-1 text-xs text-gray-400 hover:text-primary-600"
            >
              <Reply className="h-3 w-3" />
              Reply
            </button>
          )}
          {isOwn && !confirmDelete && (
            <button
              onClick={() => setConfirmDelete(true)}
              className="text-xs text-gray-400 hover:text-red-600"
            >
              <Trash2 className="h-3 w-3" />
            </button>
          )}
          {isOwn && confirmDelete && (
            <div className="flex items-center gap-1">
              <span className="text-xs text-red-600">Delete?</span>
              <button
                onClick={() => onDelete(comment.id)}
                className="text-xs font-medium text-red-600 hover:text-red-700"
              >
                Yes
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="text-xs text-gray-400 hover:text-gray-600"
              >
                No
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
