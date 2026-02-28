// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useRef, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { MoreHorizontal, Pencil, Copy, ArrowRightLeft, ExternalLink, Trash2, Loader2 } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { useClickOutside } from '@/hooks/useClickOutside'
import { statusTransitions } from '@/lib/utils'
import { updatePostStatus } from '@/hooks/useStatusUpdate'
import { createPost, deletePost } from '@/hooks/usePosts'
import { copyPostImage } from '@/services/postImages'
import type { PostWithRelations, PostStatus } from '@/lib/types'

interface PostActionMenuProps {
  post: PostWithRelations
  onPostChanged: () => void
  canCreatePost: boolean
  canDeletePost: boolean
  canApprovePost: boolean
  canManagePublishingStatus: boolean
}

export function PostActionMenu({ post, onPostChanged, canCreatePost, canDeletePost, canApprovePost, canManagePublishingStatus }: PostActionMenuProps) {
  const navigate = useNavigate()
  const [isOpen, setIsOpen] = useState(false)
  const [showStatusSub, setShowStatusSub] = useState(false)
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [loading, setLoading] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const close = useCallback(() => {
    setIsOpen(false)
    setShowStatusSub(false)
    setShowDeleteConfirm(false)
  }, [])

  useClickOutside(menuRef, close)

  const validTransitions = statusTransitions[post.status].filter((status) => {
    if (status === 'Approved' && !canApprovePost) return false
    if (status === 'Scheduled' && !canManagePublishingStatus) return false
    if (status === 'Posted' && !canManagePublishingStatus) return false
    return true
  })

  const handleStatusChange = async (newStatus: PostStatus) => {
    setLoading(true)
    try {
      await updatePostStatus({
        postId: post.id,
        currentStatus: post.status,
        newStatus,
        userId: '',
      })
      onPostChanged()
    } catch (err) {
      console.error('Status change failed:', err)
    } finally {
      setLoading(false)
      close()
    }
  }

  const handleDuplicate = async () => {
    setLoading(true)
    try {
      let copiedImagePath: string | null = null
      if (post.image_path && post.owner_id) {
        try {
          copiedImagePath = await copyPostImage(post.image_path, post.owner_id)
        } catch {
          // Image copy failed — proceed without image
          console.warn('Image copy failed during duplicate — proceeding without image.')
        }
      }

      const today = new Date().toISOString().split('T')[0]
      const newPost = await createPost({
        topic: post.topic,
        hook: post.hook,
        content_body: post.content_body,
        post_date: today,
        scheduled_time: post.scheduled_time,
        timezone: post.timezone,
        status: 'Planned' as PostStatus,
        content_pillar_id: post.content_pillar_id,
        post_type_id: post.post_type_id,
        growth_loop_stage: post.growth_loop_stage,
        owner_id: post.owner_id,
        approved_by: null,
        approved_at: null,
        draft_link: post.draft_link,
        notes: null,
        linkedin_post_urn: null,
        linkedin_post_content: null,
        post_failure_reason: null,
        image_path: copiedImagePath,
      })
      navigate(`/posts/${newPost.id}/edit`)
    } catch (err) {
      console.error('Failed to duplicate post:', err)
    } finally {
      setLoading(false)
      close()
    }
  }

  const handleDelete = async () => {
    setLoading(true)
    try {
      await deletePost(post.id)
      onPostChanged()
    } catch (err) {
      console.error('Failed to delete post:', err)
    } finally {
      setLoading(false)
      close()
    }
  }

  return (
    <div ref={menuRef} className="relative">
      <button
        onClick={(e) => {
          e.stopPropagation()
          setIsOpen(!isOpen)
        }}
        className="p-1 text-gray-400 hover:text-gray-600 rounded transition-colors duration-200"
      >
        {loading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <MoreHorizontal className="h-4 w-4" />
        )}
      </button>

      {isOpen && (
        <div
          className="absolute right-0 top-full mt-1 z-30 w-52 bg-white rounded-lg shadow-lg border border-gray-200 py-1"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Edit */}
          <button
            onClick={() => { close(); navigate(`/posts/${post.id}`) }}
            className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
          >
            <Pencil className="h-3.5 w-3.5 text-gray-400" />
            Edit
          </button>

          {/* Duplicate */}
          {canCreatePost && (
            <button
              onClick={handleDuplicate}
              disabled={loading}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              <Copy className="h-3.5 w-3.5 text-gray-400" />
              Duplicate
            </button>
          )}

          {/* Change Status */}
          {validTransitions.length > 0 && (
            <div className="relative">
              <button
                onClick={() => setShowStatusSub(!showStatusSub)}
                className="w-full flex items-center justify-between gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
              >
                <span className="flex items-center gap-2.5">
                  <ArrowRightLeft className="h-3.5 w-3.5 text-gray-400" />
                  Change Status
                </span>
                <span className="text-gray-400 text-xs">{'\u203A'}</span>
              </button>
              {showStatusSub && (
                <div className="absolute right-full top-0 mr-1 w-44 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
                  {validTransitions.map((status) => (
                    <button
                      key={status}
                      onClick={() => handleStatusChange(status)}
                      disabled={loading}
                      className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 disabled:opacity-50"
                    >
                      <StatusBadge status={status} size="sm" />
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* View on LinkedIn */}
          {post.linkedin_post_urn && (
            <a
              href={`https://www.linkedin.com/feed/update/${post.linkedin_post_urn}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={close}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-gray-700 hover:bg-gray-50"
            >
              <ExternalLink className="h-3.5 w-3.5 text-gray-400" />
              View on LinkedIn
            </a>
          )}

          {/* Delete */}
          {canDeletePost && (
            <>
              <div className="my-1 border-t border-gray-100" />
              {!showDeleteConfirm ? (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-600 hover:bg-red-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              ) : (
                <div className="px-3 py-2">
                  <p className="text-xs text-gray-500 mb-2">Are you sure? This cannot be undone.</p>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowDeleteConfirm(false)}
                      className="flex-1 px-2 py-1 text-xs font-medium text-gray-600 bg-gray-100 rounded hover:bg-gray-200"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleDelete}
                      disabled={loading}
                      className="flex-1 px-2 py-1 text-xs font-medium text-white bg-red-600 rounded hover:bg-red-700 disabled:opacity-50"
                    >
                      Delete
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  )
}
