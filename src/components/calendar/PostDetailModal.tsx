// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { X, ExternalLink, Calendar, Clock, Tag, FileText, Trash2, ArrowRight, ChevronDown, ChevronUp, Linkedin, Loader2, AlertTriangle, CheckCircle, Send } from 'lucide-react'
import { StatusBadge } from '@/components/posts/StatusBadge'
import { PillarBadge } from '@/components/posts/PillarBadge'
import { UserAvatar } from '@/components/common/UserAvatar'
import { RoleBadge } from '@/components/common/RoleBadge'
import { DeleteConfirmDialog } from '@/components/common/DeleteConfirmDialog'
import { LinkedInDeleteConfirmDialog } from '@/components/common/LinkedInDeleteConfirmDialog'
import { PostComments } from '@/components/posts/PostComments'
import { useAuth } from '@/hooks/useAuth'
import { useLinkedInConnection } from '@/hooks/useLinkedInConnection'
import { deletePost, updatePost } from '@/hooks/usePosts'
import { updatePostStatus } from '@/hooks/useStatusUpdate'
import { publishPostNow, deletePostFromLinkedIn, enableAutoSchedule } from '@/services/linkedin'
import { LINKEDIN_MAX_CHARS, calculateLinkedInCharCount, composeLinkedInContent } from '@/lib/linkedinCharCount'
import { formatDate, formatTime, canTransitionTo } from '@/lib/utils'
import { formatUserFacingError } from '@/lib/formatError'
import { toUTCDate, getTimezoneAbbreviation } from '@/lib/timezone'
import type { PostWithRelations } from '@/lib/types'

interface PostDetailModalProps {
  post: PostWithRelations | null
  isOpen: boolean
  onClose: () => void
  onDeleted: () => void
}

export function PostDetailModal({ post, isOpen, onClose, onDeleted }: PostDetailModalProps) {
  const navigate = useNavigate()
  const { profile, canDeletePost, canPublishLinkedIn, canScheduleLinkedIn, canApprovePost, canMoveToReview } = useAuth()
  const { isTeamConnected, isTeamExpired, isOAuthReady } = useLinkedInConnection()

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [linkedInDeleteError, setLinkedInDeleteError] = useState<string | null>(null)
  const [showComments, setShowComments] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [publishError, setPublishError] = useState<string | null>(null)
  const [publishWarning, setPublishWarning] = useState<string | null>(null)
  const [statusLoading, setStatusLoading] = useState(false)
  const [statusError, setStatusError] = useState<string | null>(null)

  // Reset state when post changes
  useEffect(() => {
    setPublishError(null)
    setPublishWarning(null)
    setIsPublishing(false)
    setStatusError(null)
    setStatusLoading(false)
  }, [post?.id])

  if (!isOpen || !post) return null

  // LinkedIn derived state
  const hasLinkedInContent = !!post.content_body
  const canPublishToLinkedIn = isTeamConnected && !isTeamExpired && hasLinkedInContent

  const scheduledDateTimeUTC = post.post_date && post.scheduled_time
    ? toUTCDate(post.post_date, post.scheduled_time, post.timezone || 'America/New_York')
    : new Date()
  const isImmediatePost = scheduledDateTimeUTC <= new Date(Date.now() + 1 * 60 * 1000)

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget && !deleting && !isPublishing && !statusLoading) {
      onClose()
    }
  }

  const handleViewFullDetails = () => {
    navigate(`/posts/${post.id}`)
  }

  const isPublishedOnLinkedIn = !!post.linkedin_post_urn

  const handleDeleteWithLinkedIn = async () => {
    setDeleting(true)
    setDeleteError(null)
    setLinkedInDeleteError(null)
    try {
      const result = await deletePostFromLinkedIn(post.id)
      if (!result.linkedInDeleted) {
        setLinkedInDeleteError(result.error || 'LinkedIn deletion failed')
        setDeleting(false)
        return
      }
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

  const handleDeleteLocalOnly = async () => {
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

  const handleAdvanceStatus = async (newStatus: 'Review' | 'Approved') => {
    if (!profile) return
    if (!canTransitionTo(post.status, newStatus)) {
      setStatusError(`Cannot move to "${newStatus}" from "${post.status}".`)
      return
    }
    setStatusLoading(true)
    setStatusError(null)
    try {
      await updatePostStatus({ postId: post.id, currentStatus: post.status, newStatus, userId: profile.id })
      onDeleted() // Refresh Kanban data + close modal
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : `Failed to move post to ${newStatus}.`)
    } finally {
      setStatusLoading(false)
    }
  }

  const handlePostToLinkedIn = async () => {
    if (!profile) return
    if (!canTransitionTo(post.status, 'Scheduled')) {
      setPublishError(`Cannot schedule a post in "${post.status}" status.`)
      return
    }
    setIsPublishing(true)
    setPublishError(null)
    setPublishWarning(null)

    try {
      // Compose and save linkedin_post_content
      const linkedInContent = composeLinkedInContent(post.hook, post.content_body)

      // Validate character count before any status transitions
      const charCount = calculateLinkedInCharCount(linkedInContent)
      if (charCount > LINKEDIN_MAX_CHARS) {
        setPublishError(
          `Post is ${charCount.toLocaleString()} characters (limit: ${LINKEDIN_MAX_CHARS.toLocaleString()}). Please shorten it by ${(charCount - LINKEDIN_MAX_CHARS).toLocaleString()} characters.`
        )
        setIsPublishing(false)
        return
      }

      await updatePost(post.id, { linkedin_post_content: linkedInContent } as Parameters<typeof updatePost>[1])

      // Update status to Scheduled (with history logging)
      await updatePostStatus({ postId: post.id, currentStatus: 'Approved', newStatus: 'Scheduled', userId: profile.id })

      if (isImmediatePost) {
        // Publish immediately
        const result = await publishPostNow(post.id)
        if (!result.success) {
          setPublishError(result.error || 'Failed to publish to LinkedIn')
          // Revert Scheduled → Approved so user can retry
          await updatePostStatus({ postId: post.id, currentStatus: 'Scheduled', newStatus: 'Approved', userId: profile.id })
          return // Stay on modal to show error
        }
        if (post.image_path && result.imageIncluded === false) {
          setPublishWarning('Post published to LinkedIn, but the image could not be uploaded.')
        }
      } else {
        // Enable auto-schedule flag for cron pickup
        const success = await enableAutoSchedule(post.id)
        if (!success) {
          setPublishError('Failed to schedule for LinkedIn.')
          // Revert Scheduled → Approved so user can retry
          await updatePostStatus({ postId: post.id, currentStatus: 'Scheduled', newStatus: 'Approved', userId: profile.id })
          return // Stay on modal to show error
        }
      }

      onDeleted() // Refresh calendar data — only on success
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Failed to publish to LinkedIn.')
    } finally {
      setIsPublishing(false)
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
        <div className="absolute inset-0 bg-black/50 backdrop-blur-sm animate-fade-in" />

        {/* Modal Content */}
        <div className="relative bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto animate-scale-in">
          {/* Header */}
          <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-gray-900">Post Details</h2>
            <button
              onClick={onClose}
              disabled={deleting || isPublishing || statusLoading}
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
                <span>{formatTime(post.scheduled_time)} {getTimezoneAbbreviation(post.timezone || 'America/New_York')}</span>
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
                View Inspiration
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
              <div className="p-4 bg-red-50 border border-red-200 rounded-lg break-words">
                <p className="text-sm text-red-700">{formatUserFacingError(deleteError)}</p>
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 space-y-3">
            {/* Status error */}
            {statusError && (
              <div className="flex items-center gap-2 p-2 bg-red-50 border border-red-200 rounded-lg break-words">
                <AlertTriangle className="h-3.5 w-3.5 text-red-600 flex-shrink-0" />
                <span className="text-xs text-red-700">{formatUserFacingError(statusError)}</span>
              </div>
            )}

            {/* Workflow: Drafting → Review */}
            {post.status === 'Drafting' && canMoveToReview && (
              <button
                onClick={() => handleAdvanceStatus('Review')}
                disabled={statusLoading || deleting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-600 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                {statusLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
                Submit for Review
              </button>
            )}

            {/* Workflow: Review → Approved */}
            {post.status === 'Review' && canApprovePost && (
              <button
                onClick={() => handleAdvanceStatus('Approved')}
                disabled={statusLoading || deleting}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
              >
                {statusLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle className="h-4 w-4" />}
                Approve
              </button>
            )}

            {/* LinkedIn Actions for Approved posts */}
            {post.status === 'Approved' && (
              <div className="space-y-2">
                {canPublishToLinkedIn && (isImmediatePost ? canPublishLinkedIn : canScheduleLinkedIn) && (
                  <button
                    onClick={handlePostToLinkedIn}
                    disabled={isPublishing || deleting}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0a66c2] rounded-lg hover:bg-[#004182] disabled:opacity-50 transition-colors"
                  >
                    {isPublishing ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {isImmediatePost ? 'Publishing...' : 'Scheduling...'}
                      </>
                    ) : (
                      <>
                        <Linkedin className="h-4 w-4" />
                        {isImmediatePost ? 'Post to LinkedIn Now' : 'Schedule LinkedIn Post'}
                      </>
                    )}
                  </button>
                )}

                {/* Connection warnings */}
                {!isTeamConnected && isOAuthReady && (
                  <div className="flex items-start gap-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                    <Linkedin className="h-3.5 w-3.5 text-blue-600 flex-shrink-0 mt-0.5" />
                    <span className="text-xs text-blue-700">
                      Connect LinkedIn in <Link to="/settings" className="underline font-medium">Settings</Link>
                    </span>
                  </div>
                )}
                {isTeamConnected && isTeamExpired && (
                  <div className="flex items-center gap-2 p-2 bg-amber-50 border border-amber-200 rounded-lg">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
                    <span className="text-xs text-amber-700">
                      Token expired. <Link to="/settings" className="underline font-medium">Reconnect</Link>
                    </span>
                  </div>
                )}
                {isTeamConnected && !hasLinkedInContent && (
                  <div className="flex items-center gap-2 p-2 bg-amber-50 border border-amber-200 rounded-lg">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
                    <span className="text-xs text-amber-700">Add content to enable LinkedIn publishing.</span>
                  </div>
                )}

                {/* Publish error/warning */}
                {publishError && (
                  <div className="flex items-center gap-2 p-2 bg-red-50 border border-red-200 rounded-lg break-words">
                    <AlertTriangle className="h-3.5 w-3.5 text-red-600 flex-shrink-0" />
                    <span className="text-xs text-red-700">{formatUserFacingError(publishError)}</span>
                  </div>
                )}
                {publishWarning && (
                  <div className="flex items-center gap-2 p-2 bg-amber-50 border border-amber-200 rounded-lg break-words">
                    <AlertTriangle className="h-3.5 w-3.5 text-amber-600 flex-shrink-0" />
                    <span className="text-xs text-amber-700">{publishWarning}</span>
                  </div>
                )}
              </div>
            )}

            {/* Scheduled post indicators */}
            {post.status === 'Scheduled' && !post.linkedin_post_urn && (
              <div className="flex items-center justify-center gap-2 p-2 bg-purple-50 border border-purple-200 rounded-lg">
                <Linkedin className="h-3.5 w-3.5 text-purple-600" />
                <span className="text-xs font-medium text-purple-700">Scheduled for LinkedIn</span>
              </div>
            )}
            {post.status === 'Scheduled' && post.linkedin_post_urn && (
              <div className="flex items-center justify-center gap-2 p-2 bg-blue-50 border border-blue-200 rounded-lg">
                <Linkedin className="h-3.5 w-3.5 text-blue-600" />
                <span className="text-xs text-blue-700">Already published to LinkedIn</span>
              </div>
            )}

            {/* Bottom row: Delete + View Full Details */}
            <div className="flex items-center justify-between gap-4">
              <div>
                {canDeletePost && (
                  <button
                    onClick={() => setShowDeleteConfirm(true)}
                    disabled={deleting || isPublishing}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-lg hover:bg-red-50 disabled:opacity-50"
                  >
                    <Trash2 className="h-4 w-4" />
                    Delete Post
                  </button>
                )}
              </div>
              <button
                onClick={handleViewFullDetails}
                disabled={deleting || isPublishing}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50"
              >
                View Full Details
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Dialog */}
      {isPublishedOnLinkedIn ? (
        <LinkedInDeleteConfirmDialog
          isOpen={showDeleteConfirm}
          loading={deleting}
          linkedInDeleteError={linkedInDeleteError}
          onDeleteFromLinkedIn={handleDeleteWithLinkedIn}
          onDeleteLocalOnly={handleDeleteLocalOnly}
          onCancel={() => {
            setShowDeleteConfirm(false)
            setLinkedInDeleteError(null)
          }}
        />
      ) : (
        <DeleteConfirmDialog
          isOpen={showDeleteConfirm}
          title="Delete Post?"
          message="Are you sure you want to delete this post? This action cannot be undone."
          loading={deleting}
          onConfirm={handleDeleteLocalOnly}
          onCancel={() => setShowDeleteConfirm(false)}
        />
      )}
    </>
  )
}
