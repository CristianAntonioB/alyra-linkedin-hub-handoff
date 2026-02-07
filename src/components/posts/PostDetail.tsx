import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { ExternalLink, Calendar, User, Clock, Tag, FileText, Edit, ArrowLeft, Trash2 } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { PillarBadge } from './PillarBadge'
import { StatusHistory } from './StatusHistory'
import { PostComments } from './PostComments'
import { DeleteConfirmDialog } from '@/components/common/DeleteConfirmDialog'
import { useAuth } from '@/hooks/useAuth'
import { approvePost, requestChanges, moveToReview, moveToScheduled, markAsPosted, getStatusHistory } from '@/hooks/useStatusUpdate'
import { deletePost } from '@/hooks/usePosts'
import { formatDate, formatTime, isAtRisk } from '@/lib/utils'
import type { PostWithRelations, StatusHistoryEntry } from '@/lib/types'

interface PostDetailProps {
  post: PostWithRelations
  onUpdate: () => void
  onDeleted?: () => void
}

export function PostDetail({ post, onUpdate, onDeleted }: PostDetailProps) {
  const { profile, canApprovePost, canEditPost, canMoveToReview, canDeletePost, isFounder } = useAuth()
  const [feedback, setFeedback] = useState('')
  const [loading, setLoading] = useState(false)
  const [statusHistory, setStatusHistory] = useState<StatusHistoryEntry[]>([])
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)

  const atRisk = isAtRisk(post.post_date, post.status)

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const history = await getStatusHistory(post.id)
        setStatusHistory(history)
      } catch (err) {
        console.error('Failed to fetch status history:', err)
      }
    }
    fetchHistory()
  }, [post.id])

  const handleApprove = async () => {
    if (!profile) return
    setLoading(true)
    try {
      await approvePost(post.id, post.status, profile.id, feedback || undefined)
      onUpdate()
    } catch (err) {
      console.error('Failed to approve:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleRequestChanges = async () => {
    if (!profile || !feedback.trim()) return
    setLoading(true)
    try {
      await requestChanges(post.id, post.status, profile.id, feedback)
      onUpdate()
    } catch (err) {
      console.error('Failed to request changes:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleMoveToReview = async () => {
    if (!profile) return
    setLoading(true)
    try {
      await moveToReview(post.id, post.status, profile.id)
      onUpdate()
    } catch (err) {
      console.error('Failed to move to review:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleMoveToScheduled = async () => {
    if (!profile) return
    setLoading(true)
    try {
      await moveToScheduled(post.id, post.status, profile.id)
      onUpdate()
    } catch (err) {
      console.error('Failed to move to scheduled:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleMarkAsPosted = async () => {
    if (!profile) return
    setLoading(true)
    try {
      await markAsPosted(post.id, post.status, profile.id)
      onUpdate()
    } catch (err) {
      console.error('Failed to mark as posted:', err)
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)
    setDeleteError(null)
    try {
      await deletePost(post.id)
      setShowDeleteConfirm(false)
      if (onDeleted) {
        onDeleted()
      }
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete post')
    } finally {
      setDeleting(false)
    }
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Post Details - Left Column */}
      <div className="lg:col-span-2 space-y-6">
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <Link to="/calendar" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-700">
              <ArrowLeft className="h-4 w-4" />
              Back to Calendar
            </Link>
            <div className="flex items-center gap-2">
              <StatusBadge status={post.status} />
              {atRisk && (
                <span className="px-2 py-1 text-xs font-medium text-amber-700 bg-amber-100 rounded-full">
                  AT RISK
                </span>
              )}
            </div>
          </div>

          <h1 className="text-2xl font-semibold text-gray-900 mb-2">{post.topic}</h1>

          {post.hook && (
            <p className="text-lg text-gray-600 italic mb-4">"{post.hook}"</p>
          )}

          {post.content_body && (
            <div className="mb-6 p-4 bg-gray-50 rounded-lg">
              <h4 className="text-sm font-medium text-gray-700 mb-2">Post Content</h4>
              <p className="text-sm text-gray-600 whitespace-pre-wrap">{post.content_body}</p>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar className="h-4 w-4" />
              <span>{formatDate(post.post_date)}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <Clock className="h-4 w-4" />
              <span>{formatTime(post.scheduled_time)}</span>
            </div>
            {post.owner && (
              <div className="flex items-center gap-2 text-gray-600">
                <User className="h-4 w-4" />
                <span>{post.owner.name}</span>
              </div>
            )}
            {post.content_pillar && (
              <div className="flex items-center gap-2">
                <Tag className="h-4 w-4 text-gray-400" />
                <PillarBadge name={post.content_pillar.name} />
              </div>
            )}
            {post.growth_loop && (
              <div className="flex items-center gap-2 text-gray-600">
                <span className="font-medium">Stage {post.growth_loop.stage_number}:</span>
                <span>{post.growth_loop.stage_name}</span>
              </div>
            )}
            {post.post_type && (
              <div className="flex items-center gap-2 text-gray-600">
                <FileText className="h-4 w-4" />
                <span>{post.post_type.name}</span>
              </div>
            )}
          </div>

          {post.draft_link && (
            <a
              href={post.draft_link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-primary-700 bg-primary-50 rounded-lg hover:bg-primary-100"
            >
              <ExternalLink className="h-4 w-4" />
              Open External Draft
            </a>
          )}

          {post.notes && (
            <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-lg">
              <h4 className="text-sm font-medium text-amber-800 mb-1">Feedback</h4>
              <p className="text-sm text-amber-700">{post.notes}</p>
            </div>
          )}

          {post.experiment_tag && (
            <div className="mt-4">
              <span className="text-xs text-gray-500">Experiment: </span>
              <span className="text-xs font-medium text-gray-700">{post.experiment_tag}</span>
            </div>
          )}
        </div>

        {/* Comments */}
        <PostComments postId={post.id} />
      </div>

      {/* Actions & History - Right Column */}
      <div className="space-y-6">
        {/* Actions */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Actions</h3>

          {/* Founder Actions - Approve/Request Changes */}
          {canApprovePost && post.status === 'Review' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Feedback {!isFounder && '(optional)'}
                </label>
                <textarea
                  value={feedback}
                  onChange={(e) => setFeedback(e.target.value)}
                  rows={3}
                  placeholder="Add feedback for the content lead..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                />
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handleApprove}
                  disabled={loading}
                  className="flex-1 px-4 py-2 text-sm font-medium text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  Approve
                </button>
                <button
                  onClick={handleRequestChanges}
                  disabled={loading || !feedback.trim()}
                  className="flex-1 px-4 py-2 text-sm font-medium text-amber-700 bg-amber-100 rounded-lg hover:bg-amber-200 disabled:opacity-50"
                >
                  Request Changes
                </button>
              </div>
            </div>
          )}

          {/* Content Lead Actions */}
          {canMoveToReview && (post.status === 'Planned' || post.status === 'Drafting') && (
            <button
              onClick={handleMoveToReview}
              disabled={loading}
              className="w-full px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50"
            >
              Move to Review
            </button>
          )}

          {/* Schedule/Post Actions */}
          {post.status === 'Approved' && (
            <button
              onClick={handleMoveToScheduled}
              disabled={loading}
              className="w-full px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 disabled:opacity-50"
            >
              Mark as Scheduled
            </button>
          )}

          {post.status === 'Scheduled' && (
            <button
              onClick={handleMarkAsPosted}
              disabled={loading}
              className="w-full px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
            >
              Mark as Posted
            </button>
          )}

          {/* Edit Button */}
          {canEditPost && post.status !== 'Posted' && (
            <Link
              to={`/posts/${post.id}/edit`}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <Edit className="h-4 w-4" />
              Edit Post
            </Link>
          )}

          {/* Delete Button */}
          {canDeletePost && (
            <button
              onClick={() => setShowDeleteConfirm(true)}
              disabled={deleting}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-lg hover:bg-red-50 disabled:opacity-50"
            >
              <Trash2 className="h-4 w-4" />
              Delete Post
            </button>
          )}

          {/* Delete Error */}
          {deleteError && (
            <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{deleteError}</p>
            </div>
          )}
        </div>

        {/* Status History */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Status History</h3>
          <StatusHistory history={statusHistory} />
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
    </div>
  )
}
