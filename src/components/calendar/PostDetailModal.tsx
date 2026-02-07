import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { X, ExternalLink, Calendar, Clock, Tag, FileText, Trash2, ArrowRight, ChevronDown, ChevronUp } from 'lucide-react'
import { StatusBadge } from '@/components/posts/StatusBadge'
import { PillarBadge } from '@/components/posts/PillarBadge'
import { UserAvatar } from '@/components/common/UserAvatar'
import { RoleBadge } from '@/components/common/RoleBadge'
import { DeleteConfirmDialog } from '@/components/common/DeleteConfirmDialog'
import { PostComments } from '@/components/posts/PostComments'
import { useAuth } from '@/hooks/useAuth'
import { deletePost } from '@/hooks/usePosts'
import { formatDate, formatTime } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

interface PostDetailModalProps {
  post: PostWithRelations | null
  isOpen: boolean
  onClose: () => void
  onDeleted: () => void
}

export function PostDetailModal({ post, isOpen, onClose, onDeleted }: PostDetailModalProps) {
  const navigate = useNavigate()
  const { canDeletePost } = useAuth()
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [showComments, setShowComments] = useState(false)

  if (!isOpen || !post) return null

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !deleting) {
      onClose()
    }
  }

  const handleViewFullDetails = () => {
    navigate(`/posts/${post.id}`)
  }

  const handleDelete = async () => {
    setDeleting(true)
    setDeleteError(null)
    try {
      await deletePost(post.id)
      setShowDeleteConfirm(false)
      onDeleted()
      onClose()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete post')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <>
      {/* Modal */}
      <div
        className="fixed inset-0 z-50 flex items-center justify-center p-4"
        onClick={handleBackdropClick}
      >
        {/* Backdrop */}
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />

        {/* Modal Content */}
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Post Details</h2>
            <button
              onClick={onClose}
              disabled={deleting}
              className="text-gray-400 hover:text-gray-600 disabled:opacity-50"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Body */}
          <div className="p-6 space-y-6">
            {/* Status */}
            <div className="flex items-center justify-between">
              <StatusBadge status={post.status} />
            </div>

            {/* Topic and Hook */}
            <div>
              <h3 className="text-xl font-semibold text-gray-900 mb-2">{post.topic}</h3>
              {post.hook && (
                <p className="text-base text-gray-600 italic mb-3">"{post.hook}"</p>
              )}
              {post.content_body && (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                  <h4 className="text-xs font-medium text-gray-500 mb-2">Post Content</h4>
                  <p className="text-sm text-gray-700 whitespace-pre-wrap">{post.content_body}</p>
                </div>
              )}
            </div>

            {/* Details Grid */}
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div className="flex items-center gap-2 text-gray-600">
                <Calendar className="h-4 w-4" />
                <span>{formatDate(post.post_date)}</span>
              </div>
              <div className="flex items-center gap-2 text-gray-600">
                <Clock className="h-4 w-4" />
                <span>{formatTime(post.scheduled_time)}</span>
              </div>
              {post.content_pillar && (
                <div className="flex items-center gap-2">
                  <Tag className="h-4 w-4 text-gray-400" />
                  <PillarBadge name={post.content_pillar.name} />
                </div>
              )}
              {post.post_type && (
                <div className="flex items-center gap-2 text-gray-600">
                  <FileText className="h-4 w-4" />
                  <span>{post.post_type.name}</span>
                </div>
              )}
              {post.growth_loop && (
                <div className="col-span-2 flex items-center gap-2 text-gray-600">
                  <span className="font-medium">Stage {post.growth_loop.stage_number}:</span>
                  <span>{post.growth_loop.stage_name}</span>
                </div>
              )}
            </div>

            {/* Owner */}
            {post.owner && (
              <div className="p-4 bg-gray-50 rounded-lg">
                <h4 className="text-xs font-medium text-gray-500 mb-2">Created by</h4>
                <div className="flex items-center gap-2">
                  <UserAvatar profile={post.owner} size="sm" />
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium text-gray-900">{post.owner.name}</span>
                    <RoleBadge role={post.owner.role} size="xs" />
                  </div>
                </div>
              </div>
            )}

            {/* Approver */}
            {post.approver && post.approved_at && (
              <div className="p-4 bg-green-50 rounded-lg">
                <h4 className="text-xs font-medium text-green-700 mb-2">Approved by</h4>
                <div className="flex items-center gap-2">
                  <UserAvatar profile={post.approver} size="sm" />
                  <div>
                    <div className="text-sm font-medium text-gray-900">{post.approver.name}</div>
                    <div className="text-xs text-gray-500">
                      {new Date(post.approved_at).toLocaleDateString()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Draft Link */}
            {post.draft_link && (
              <a
                href={post.draft_link}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-700 bg-primary-50 rounded-lg hover:bg-primary-100"
              >
                <ExternalLink className="h-4 w-4" />
                Open External Draft
              </a>
            )}

            {/* Feedback/Notes */}
            {post.notes && (
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <h4 className="text-sm font-medium text-amber-800 mb-1">Feedback</h4>
                <p className="text-sm text-amber-700">{post.notes}</p>
              </div>
            )}

            {/* Comments Section - Collapsible */}
            <div className="border-t border-gray-200 pt-6">
              <button
                onClick={() => setShowComments(!showComments)}
                className="flex items-center justify-between w-full text-left mb-4 hover:text-primary-600 transition-colors"
              >
                <h4 className="text-sm font-medium text-gray-900">Comments</h4>
                {showComments ? (
                  <ChevronUp className="h-4 w-4 text-gray-400" />
                ) : (
                  <ChevronDown className="h-4 w-4 text-gray-400" />
                )}
              </button>
              {showComments && <PostComments postId={post.id} />}
            </div>

            {/* Delete Error */}
            {deleteError && (
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700">{deleteError}</p>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex items-center justify-between gap-4">
            <div>
              {canDeletePost && (
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={deleting}
                  className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-lg hover:bg-red-50 disabled:opacity-50"
                >
                  <Trash2 className="h-4 w-4" />
                  Delete Post
                </button>
              )}
            </div>
            <button
              onClick={handleViewFullDetails}
              disabled={deleting}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              View Full Details
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      <DeleteConfirmDialog
        isOpen={showDeleteConfirm}
        title="Delete Post?"
        message="Are you sure you want to delete this post? This action cannot be undone."
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setShowDeleteConfirm(false)}
      />
    </>
  )
}
