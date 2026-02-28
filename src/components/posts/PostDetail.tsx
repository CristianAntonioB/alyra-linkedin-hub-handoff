// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ExternalLink, Calendar, User, Clock, Tag, FileText, Edit, ArrowLeft, Trash2, Linkedin, CheckCircle, RotateCcw, AlertTriangle, Loader2, Copy, ImageIcon } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { PillarBadge } from './PillarBadge'
import { StatusHistory } from './StatusHistory'
import { PostComments } from './PostComments'
import { PostAnalyticsCard } from './PostAnalyticsCard'
import { DeleteConfirmDialog } from '@/components/common/DeleteConfirmDialog'
import { LinkedInDeleteConfirmDialog } from '@/components/common/LinkedInDeleteConfirmDialog'
import { useAuth } from '@/hooks/useAuth'
import { useLinkedInConnection } from '@/hooks/useLinkedInConnection'
import { updatePostStatus, getStatusHistory } from '@/hooks/useStatusUpdate'
import { createPost, updatePost, deletePost } from '@/hooks/usePosts'
import { supabase } from '@/lib/supabase'
import { publishPostNow, deletePostFromLinkedIn, enableAutoSchedule, disableAutoSchedule } from '@/services/linkedin'
import { LINKEDIN_MAX_CHARS, calculateLinkedInCharCount, composeLinkedInContent } from '@/lib/linkedinCharCount'
import { resolvePostImageUrl, copyPostImage, deletePostImage } from '@/services/postImages'
import { formatDate, formatTime, isAtRisk, canTransitionTo, canFastTrackToScheduled } from '@/lib/utils'
import { formatUserFacingError } from '@/lib/formatError'
import { toUTCDate, getTimezoneAbbreviation } from '@/lib/timezone'
import type { PostWithRelations, StatusHistoryEntry, PostStatus } from '@/lib/types'

interface PostDetailProps {
  post: PostWithRelations
  onUpdate: () => void
  onDeleted?: () => void
}

export function PostDetail({ post, onUpdate, onDeleted }: PostDetailProps) {
  const navigate = useNavigate()
  const { profile, canCreatePost, canApprovePost, canEditPost, canMoveToReview, canDeletePost, canPublishLinkedIn, canScheduleLinkedIn, canManagePublishingStatus } = useAuth()
  const { isTeamConnected, isTeamExpired, isOAuthReady } = useLinkedInConnection()
  // Optimistic status overlay — shows the new status instantly before server confirms
  const [optimisticStatus, setOptimisticStatus] = useState<PostStatus | null>(null)
  const displayStatus = optimisticStatus ?? post.status
  const [duplicating, setDuplicating] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [sendBackFeedback, setSendBackFeedback] = useState('')
  const [loading, setLoading] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [publishError, setPublishError] = useState<string | null>(null)
  const [publishWarning, setPublishWarning] = useState<string | null>(null)
  const [statusHistory, setStatusHistory] = useState<StatusHistoryEntry[]>([])
  const [showSendBackForm, setShowSendBackForm] = useState(false)
  const [showRevertForm, setShowRevertForm] = useState(false)
  const [revertReason, setRevertReason] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [linkedInDeleteError, setLinkedInDeleteError] = useState<string | null>(null)
  const [statusError, setStatusError] = useState<string | null>(null)
  const [imageUrl, setImageUrl] = useState<string | null>(null)
  const [imageUrlFailed, setImageUrlFailed] = useState(false)
  const [removingImage, setRemovingImage] = useState(false)

  // Check if LinkedIn publishing is available
  const hasLinkedInContent = !!post.content_body
  const canPublishToLinkedIn = isTeamConnected && !isTeamExpired && hasLinkedInContent

  // Determine if the scheduled time is "now" (within 1 minute) for button label
  const scheduledDateTimeUTC = post.post_date && post.scheduled_time
    ? toUTCDate(post.post_date, post.scheduled_time, post.timezone || 'America/New_York')
    : new Date()
  const isImmediatePost = scheduledDateTimeUTC <= new Date(Date.now() + 1 * 60 * 1000)

  // 3-state schedule status for the banner: future → pending (grace period) → overdue
  const OVERDUE_GRACE_MS = 5 * 60 * 1000 // 5 minutes
  const scheduleStatus: 'future' | 'pending' | 'overdue' =
    scheduledDateTimeUTC > new Date() ? 'future'
    : (Date.now() - scheduledDateTimeUTC.getTime()) < OVERDUE_GRACE_MS ? 'pending'
    : 'overdue'

  // Clear optimistic overlay when actual post data refreshes
  useEffect(() => {
    setOptimisticStatus(null)
    setStatusError(null)
  }, [post.status])

  const atRisk = isAtRisk(post.post_date, displayStatus)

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
  }, [post.id, post.status])

  useEffect(() => {
    if (post.image_path) {
      resolvePostImageUrl(post.image_path).then(result => {
        setImageUrl(result.url)
        setImageUrlFailed(result.urlFailed)
      })
    } else {
      setImageUrl(null)
      setImageUrlFailed(false)
    }
  }, [post.image_path])

  const optimisticCallbacks = {
    onOptimisticUpdate: (s: PostStatus) => setOptimisticStatus(s),
    onRevert: (s: PostStatus) => setOptimisticStatus(s),
  }

  const handleApprove = async () => {
    if (!profile) return
    if (!canApprovePost) {
      setStatusError('You do not have permission to approve posts.')
      return
    }
    if (!canTransitionTo(post.status, 'Approved')) {
      setStatusError(`Cannot approve a post in "${post.status}" status.`)
      return
    }
    setLoading(true)
    setStatusError(null)
    try {
      await updatePostStatus({ postId: post.id, currentStatus: post.status, newStatus: 'Approved', userId: profile.id, notes: feedback || undefined, ...optimisticCallbacks })
      onUpdate()
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to approve post.')
    } finally {
      setLoading(false)
    }
  }

  const handleMoveToReview = async () => {
    if (!profile) return
    if (!canMoveToReview) {
      setStatusError('You do not have permission to move posts to Review.')
      return
    }
    if (!canTransitionTo(post.status, 'Review')) {
      setStatusError(`Cannot move to Review from "${post.status}" status.`)
      return
    }
    setLoading(true)
    setStatusError(null)
    try {
      await updatePostStatus({ postId: post.id, currentStatus: post.status, newStatus: 'Review', userId: profile.id, ...optimisticCallbacks })
      onUpdate()
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to move to review.')
    } finally {
      setLoading(false)
    }
  }

  const handlePostToLinkedIn = async (forcePublishNow = false) => {
    if (!profile) return
    if (!canFastTrackToScheduled(post.status)) {
      setStatusError(`Cannot schedule a post in "${post.status}" status.`)
      return
    }
    const originalStatus = post.status
    setLoading(true)
    setIsPublishing(true)
    setPublishError(null)
    setPublishWarning(null)
    setStatusError(null)

    try {
      // Compose LinkedIn content from hook + body and save before publishing
      const linkedInContent = composeLinkedInContent(post.hook, post.content_body)

      // Validate character count before any status transitions
      const charCount = calculateLinkedInCharCount(linkedInContent)
      if (charCount > LINKEDIN_MAX_CHARS) {
        setPublishError(
          `Post is ${charCount.toLocaleString()} characters (limit: ${LINKEDIN_MAX_CHARS.toLocaleString()}). Please shorten it by ${(charCount - LINKEDIN_MAX_CHARS).toLocaleString()} characters before publishing.`
        )
        setLoading(false)
        setIsPublishing(false)
        return
      }

      // Check if identical content was already published to LinkedIn
      const { count } = await supabase
        .from('posts')
        .select('id', { count: 'exact', head: true })
        .neq('id', post.id)
        .not('linkedin_post_urn', 'is', null)
        .eq('linkedin_post_content', linkedInContent)
      if (count && count > 0) {
        const proceed = window.confirm(
          'Identical content has already been published to LinkedIn from another post.\n\n' +
          'LinkedIn does not allow duplicate posts — publishing will likely fail. ' +
          'Please modify the content first.\n\n' +
          'Proceed anyway?'
        )
        if (!proceed) {
          setLoading(false)
          setIsPublishing(false)
          return
        }
      }

      // Warn about unresolvable image — the edge function may still publish it
      if (post.image_path && imageUrlFailed) {
        const proceed = window.confirm(
          'An image is attached to this post but could not be previewed. ' +
          'It may still be published to LinkedIn. ' +
          'Continue publishing, or cancel to review/remove the image?'
        )
        if (!proceed) {
          setLoading(false)
          setIsPublishing(false)
          return
        }
      }

      await updatePost(post.id, { linkedin_post_content: linkedInContent })

      // Update status to Scheduled (with history logging)
      await updatePostStatus({ postId: post.id, currentStatus: post.status, newStatus: 'Scheduled', userId: profile.id, ...optimisticCallbacks })

      if (isImmediatePost || forcePublishNow) {
        // Publish immediately
        const result = await publishPostNow(post.id)
        if (!result.success) {
          setPublishError(result.error || 'Failed to publish to LinkedIn')
          // Revert status back to original so the user can retry
          await updatePostStatus({ postId: post.id, currentStatus: 'Scheduled', newStatus: originalStatus, userId: profile.id, ...optimisticCallbacks })
          return
        }
        // Handle partial success: LinkedIn published but status transition failed
        if (result.statusTransitioned === false) {
          try {
            await updatePostStatus({ postId: post.id, currentStatus: 'Scheduled', newStatus: 'Posted', userId: profile.id, ...optimisticCallbacks })
          } catch {
            setPublishWarning('Post published to LinkedIn successfully, but status could not be updated. Click "Mark as Posted" to update the status manually.')
          }
        }
        if (post.image_path && result.imageIncluded === false) {
          setPublishWarning(`Post published, but image could not be uploaded${result.imageError ? ': ' + result.imageError : ''}. Published as text-only.`)
        } else if (result.verificationWarning) {
          setPublishWarning(result.verificationWarning)
        }
      } else {
        // Schedule for future publishing via cron
        const success = await enableAutoSchedule(post.id)
        if (!success) {
          setPublishError('Failed to schedule for LinkedIn.')
          await updatePostStatus({ postId: post.id, currentStatus: 'Scheduled', newStatus: originalStatus, userId: profile.id, ...optimisticCallbacks })
          return
        }
      }

      onUpdate()
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to schedule post.')
    } finally {
      setLoading(false)
      setIsPublishing(false)
    }
  }

  const handleCancelAutoSchedule = async () => {
    setLoading(true)
    setStatusError(null)
    try {
      const success = await disableAutoSchedule(post.id)
      if (!success) {
        setStatusError('Failed to cancel LinkedIn schedule.')
        return
      }
      onUpdate()
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to cancel schedule.')
    } finally {
      setLoading(false)
    }
  }

  const handlePublishScheduledNow = async () => {
    if (!profile) return
    setIsPublishing(true)
    setPublishError(null)
    setPublishWarning(null)
    try {
      // Re-compose and re-save linkedin_post_content from source of truth
      const linkedInContent = composeLinkedInContent(post.hook, post.content_body)
      const charCount = calculateLinkedInCharCount(linkedInContent)
      if (charCount > LINKEDIN_MAX_CHARS) {
        setPublishError(
          `Post is ${charCount.toLocaleString()} characters (limit: ${LINKEDIN_MAX_CHARS.toLocaleString()}). Please shorten it by ${(charCount - LINKEDIN_MAX_CHARS).toLocaleString()} characters before publishing.`
        )
        setIsPublishing(false)
        return
      }
      await updatePost(post.id, { linkedin_post_content: linkedInContent })

      const result = await publishPostNow(post.id)
      if (!result.success) {
        setPublishError(result.error || 'Failed to publish to LinkedIn')
        return
      }
      // Handle partial success: LinkedIn published but status transition failed
      if (result.statusTransitioned === false) {
        try {
          await updatePostStatus({ postId: post.id, currentStatus: 'Scheduled', newStatus: 'Posted', userId: profile.id, ...optimisticCallbacks })
        } catch {
          setPublishWarning('Post published to LinkedIn successfully, but status could not be updated. Click "Mark as Posted" to update the status manually.')
        }
      }
      if (post.image_path && result.imageIncluded === false) {
        setPublishWarning(`Post published, but image could not be uploaded${result.imageError ? ': ' + result.imageError : ''}. Published as text-only.`)
      }
      onUpdate()
    } catch (err) {
      setPublishError(err instanceof Error ? err.message : 'Failed to publish to LinkedIn')
    } finally {
      setIsPublishing(false)
    }
  }

  const handleMoveToScheduled = async () => {
    if (!profile) return
    if (!canManagePublishingStatus) {
      setStatusError('You do not have permission to schedule posts.')
      return
    }
    if (!canFastTrackToScheduled(post.status)) {
      setStatusError(`Cannot schedule a post in "${post.status}" status.`)
      return
    }
    const originalStatus = post.status
    setLoading(true)
    setIsPublishing(true)
    setPublishError(null)
    setStatusError(null)

    try {
      // Save linkedin_post_content before scheduling (same as handlePostToLinkedIn); clear stale failure reason
      if (canPublishToLinkedIn) {
        const linkedInContent = composeLinkedInContent(post.hook, post.content_body)

        // Validate character count before any status transitions
        const charCount = calculateLinkedInCharCount(linkedInContent)
        if (charCount > LINKEDIN_MAX_CHARS) {
          setPublishError(
            `Post is ${charCount.toLocaleString()} characters (limit: ${LINKEDIN_MAX_CHARS.toLocaleString()}). Please shorten it by ${(charCount - LINKEDIN_MAX_CHARS).toLocaleString()} characters before publishing.`
          )
          setLoading(false)
          setIsPublishing(false)
          return
        }

        // Check if identical content was already published to LinkedIn
        const { count } = await supabase
          .from('posts')
          .select('id', { count: 'exact', head: true })
          .neq('id', post.id)
          .not('linkedin_post_urn', 'is', null)
          .eq('linkedin_post_content', linkedInContent)
        if (count && count > 0) {
          const proceed = window.confirm(
            'Identical content has already been published to LinkedIn from another post.\n\n' +
            'LinkedIn does not allow duplicate posts — publishing will likely fail. ' +
            'Please modify the content first.\n\n' +
            'Proceed anyway?'
          )
          if (!proceed) {
            setLoading(false)
            setIsPublishing(false)
            return
          }
        }

        await updatePost(post.id, { linkedin_post_content: linkedInContent, post_failure_reason: null })
      }

      await updatePostStatus({ postId: post.id, currentStatus: post.status, newStatus: 'Scheduled', userId: profile.id, ...optimisticCallbacks })

      // Enable auto-scheduling so the cron job publishes at the scheduled time
      if (canPublishToLinkedIn) {
        if (isImmediatePost) {
          const result = await publishPostNow(post.id)
          if (!result.success) {
            setPublishError(result.error || 'Failed to publish to LinkedIn')
            await updatePostStatus({ postId: post.id, currentStatus: 'Scheduled', newStatus: originalStatus, userId: profile.id, ...optimisticCallbacks })
            return
          }
        } else {
          const success = await enableAutoSchedule(post.id)
          if (!success) {
            setPublishError('Failed to schedule for LinkedIn.')
            await updatePostStatus({ postId: post.id, currentStatus: 'Scheduled', newStatus: originalStatus, userId: profile.id, ...optimisticCallbacks })
            return
          }
        }
      }

      onUpdate()
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to schedule post.')
    } finally {
      setLoading(false)
      setIsPublishing(false)
    }
  }

  const handleMarkAsPosted = async () => {
    if (!profile) return
    if (!canManagePublishingStatus) {
      setStatusError('You do not have permission to mark posts as posted.')
      return
    }
    if (!canTransitionTo(post.status, 'Posted')) {
      setStatusError(`Cannot mark as posted from "${post.status}" status.`)
      return
    }
    setLoading(true)
    setStatusError(null)
    try {
      await updatePostStatus({ postId: post.id, currentStatus: post.status, newStatus: 'Posted', userId: profile.id, ...optimisticCallbacks })
      onUpdate()
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to mark as posted.')
    } finally {
      setLoading(false)
    }
  }

  // Send back from Approved or Scheduled status
  const handleSendBack = async () => {
    if (!profile) return
    if (!canTransitionTo(post.status, 'Drafting')) {
      setStatusError(`Cannot send back a post in "${post.status}" status.`)
      return
    }
    setLoading(true)
    setStatusError(null)
    try {
      await updatePostStatus({ postId: post.id, currentStatus: post.status, newStatus: 'Drafting', userId: profile.id, notes: sendBackFeedback.trim() || undefined, ...optimisticCallbacks })
      setSendBackFeedback('')
      setShowSendBackForm(false)
      onUpdate()
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : 'Failed to send back for changes.')
    } finally {
      setLoading(false)
    }
  }

  // Generic revert handler — available to ALL roles
  const handleRevertStatus = async (targetStatus: PostStatus) => {
    if (!profile) return
    if (!canTransitionTo(post.status, targetStatus)) {
      setStatusError(`Cannot revert to "${targetStatus}" from "${post.status}".`)
      return
    }
    setLoading(true)
    setStatusError(null)
    try {
      await updatePostStatus({
        postId: post.id,
        currentStatus: post.status,
        newStatus: targetStatus,
        userId: profile.id,
        notes: revertReason.trim() || undefined,
        ...optimisticCallbacks,
      })
      setRevertReason('')
      setShowRevertForm(false)
      onUpdate()
    } catch (err) {
      setStatusError(err instanceof Error ? err.message : `Failed to revert to ${targetStatus}.`)
    } finally {
      setLoading(false)
    }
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
      onDeleted?.()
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
      onDeleted?.()
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Failed to delete post')
    } finally {
      setDeleting(false)
    }
  }

  const handleRemoveImage = async () => {
    if (!post.image_path) return
    setRemovingImage(true)
    try {
      await deletePostImage(post.image_path)
      await updatePost(post.id, { image_path: null })
      setImageUrl(null)
      setImageUrlFailed(false)
      onUpdate()
    } catch (err) {
      console.error('Failed to remove image:', err)
      setStatusError(err instanceof Error ? err.message : 'Failed to remove image.')
    } finally {
      setRemovingImage(false)
    }
  }

  const handleDuplicate = async () => {
    if (!profile) return

    // Warn if duplicating a post that was already published to LinkedIn
    if (post.linkedin_post_urn) {
      const proceed = window.confirm(
        'This post was already published to LinkedIn. The duplicate will have identical content.\n\n' +
        'LinkedIn does not allow publishing identical posts — you will need to modify the content before scheduling the duplicate.\n\n' +
        'Continue?'
      )
      if (!proceed) return
    }

    setDuplicating(true)
    try {
      let copiedImagePath: string | null = null
      if (post.image_path) {
        try {
          copiedImagePath = await copyPostImage(post.image_path, profile.id)
        } catch (err) {
          const msg = err instanceof Error ? err.message : 'Failed to copy image'
          const proceed = window.confirm(
            `Could not duplicate the attached image: ${msg}\n\n` +
            'The post will be duplicated without an image. Continue?'
          )
          if (!proceed) {
            setDuplicating(false)
            return
          }
        }
      }

      const today = new Date().toISOString().split('T')[0]
      const newPost = await createPost({
        topic: post.topic,
        hook: post.hook,
        content_body: post.content_body,
        content_pillar_id: post.content_pillar_id,
        post_type_id: post.post_type_id,
        growth_loop_stage: post.growth_loop_stage,
        cta_type: post.cta_type,
        cta_link: post.cta_link,
        lead_magnet_id: post.lead_magnet_id,
        draft_link: post.draft_link,
        experiment_tag: post.experiment_tag,
        scheduled_time: post.scheduled_time,
        timezone: post.timezone,
        owner_id: profile.id,
        status: 'Planned',
        post_date: today,
        notes: null,
        approved_by: null,
        approved_at: null,
        linkedin_post_urn: null,
        posted_at: null,
        auto_schedule_enabled: false,
        linkedin_post_content: null,
        post_failure_reason: null,
        image_path: copiedImagePath,
      })
      navigate(`/posts/${newPost.id}/edit`)
    } catch (err) {
      console.error('Failed to duplicate post:', err)
    } finally {
      setDuplicating(false)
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
              <StatusBadge status={displayStatus} />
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

          {imageUrl && (
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <ImageIcon className="h-4 w-4" />
                Attached Image
              </h4>
              <img
                src={imageUrl}
                alt="Post image"
                className="max-w-full rounded-lg border border-gray-200"
              />
              {canEditPost && displayStatus !== 'Posted' && (
                <button
                  type="button"
                  onClick={handleRemoveImage}
                  disabled={removingImage}
                  className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {removingImage ? 'Removing...' : 'Remove Image'}
                </button>
              )}
            </div>
          )}
          {!imageUrl && imageUrlFailed && post.image_path && (
            <div className="mb-6">
              <h4 className="text-sm font-medium text-gray-700 mb-2 flex items-center gap-2">
                <ImageIcon className="h-4 w-4" />
                Attached Image
              </h4>
              <div className="flex items-start gap-3 p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                <div className="flex-1">
                  <p className="text-sm font-medium text-amber-800">
                    Image attached but preview unavailable
                  </p>
                  <p className="text-xs text-amber-700 mt-1">
                    An image is stored for this post but cannot be displayed. It may still be published to LinkedIn.
                    Remove the image below if it was not intended.
                  </p>
                  {canEditPost && displayStatus !== 'Posted' && (
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      disabled={removingImage}
                      className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50 disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {removingImage ? 'Removing...' : 'Remove Image'}
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4 text-sm">
            <div className="flex items-center gap-2 text-gray-600">
              <Calendar className="h-4 w-4" />
              <span>{formatDate(post.post_date)}</span>
            </div>
            <div className="flex items-center gap-2 text-gray-600">
              <Clock className="h-4 w-4" />
              <span>{formatTime(post.scheduled_time)} {getTimezoneAbbreviation(post.timezone || 'America/New_York')}</span>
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
              View Inspiration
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

        {/* Analytics */}
        <PostAnalyticsCard postId={post.id} status={displayStatus} />

        {/* Comments */}
        <PostComments postId={post.id} />
      </div>

      {/* Actions & History - Right Column */}
      <div className="space-y-6">
        {/* Publish Failure Reason (persisted) — hidden when the overdue indicator already shows it inline */}
        {post.post_failure_reason && !(displayStatus === 'Scheduled' && post.auto_schedule_enabled && !post.linkedin_post_urn && scheduleStatus === 'overdue') && (
          <div className="flex items-start gap-2 p-3 bg-red-50 border border-red-200 rounded-lg break-words">
            <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
            <div className="text-sm text-red-700">
              <p className="font-medium">Publishing failed</p>
              <p className="mt-0.5">{formatUserFacingError(post.post_failure_reason)}</p>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Actions</h3>

          {/* Status Change Error */}
          {statusError && (
            <div className="mb-4 flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg break-words">
              <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0" />
              <span className="text-sm text-red-700">{statusError}</span>
            </div>
          )}

          {/* LinkedIn Publishing — visible for all non-Posted/non-Scheduled statuses */}
          {displayStatus !== 'Posted' && displayStatus !== 'Scheduled' && !post.linkedin_post_urn && (canScheduleLinkedIn || canPublishLinkedIn) && (
            <div className="space-y-3 pb-4 mb-4 border-b border-gray-200">
              <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">LinkedIn Publishing</p>

              {/* Schedule LinkedIn Post — for future-dated posts */}
              {canPublishToLinkedIn && canScheduleLinkedIn && !isImmediatePost && (
                <button
                  onClick={() => handlePostToLinkedIn()}
                  disabled={loading || isPublishing}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#0a66c2] bg-white border border-[#0a66c2]/30 rounded-lg hover:bg-[#0a66c2]/5 hover:border-[#0a66c2]/50 disabled:opacity-50 transition-colors"
                >
                  {isPublishing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Scheduling LinkedIn post...
                    </>
                  ) : (
                    <>
                      <Linkedin className="h-4 w-4" />
                      Schedule LinkedIn Post
                    </>
                  )}
                </button>
              )}

              {/* Publish Now — always publishes immediately */}
              {canPublishToLinkedIn && canPublishLinkedIn && (
                <button
                  onClick={() => handlePostToLinkedIn(true)}
                  disabled={loading || isPublishing}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0a66c2] rounded-lg hover:bg-[#004182] disabled:opacity-50 transition-colors"
                >
                  {isPublishing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Publishing to LinkedIn...
                    </>
                  ) : (
                    <>
                      <Linkedin className="h-4 w-4" />
                      Post to LinkedIn Now
                    </>
                  )}
                </button>
              )}

              {/* Info: LinkedIn not configured */}
              {!isOAuthReady && (
                <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <Linkedin className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-700">
                    <p className="font-medium">LinkedIn not configured</p>
                    <p className="mt-0.5">Add your LinkedIn API credentials in <Link to="/settings" className="underline font-medium">Settings</Link> to enable direct posting.</p>
                  </div>
                </div>
              )}

              {/* Info: LinkedIn not connected */}
              {isOAuthReady && !isTeamConnected && (
                <div className="flex items-start gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <Linkedin className="h-4 w-4 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-700">
                    <p className="font-medium">LinkedIn not connected</p>
                    <p className="mt-0.5">Connect your team LinkedIn account in <Link to="/settings" className="underline font-medium">Settings</Link> to enable direct posting.</p>
                  </div>
                </div>
              )}

              {/* Warning if no content body */}
              {isTeamConnected && !hasLinkedInContent && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                  <span className="text-sm text-amber-700">
                    Add content body to enable LinkedIn publishing.
                  </span>
                </div>
              )}

              {/* Image will be included indicator */}
              {post.image_path && canPublishToLinkedIn && (
                <div className={`flex items-start gap-2 p-3 rounded-lg ${
                  imageUrlFailed
                    ? 'bg-amber-50 border border-amber-200'
                    : 'bg-green-50 border border-green-200'
                }`}>
                  {imageUrlFailed ? (
                    <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  ) : (
                    <CheckCircle className="h-4 w-4 text-green-600 flex-shrink-0 mt-0.5" />
                  )}
                  <span className={`text-sm ${imageUrlFailed ? 'text-amber-700' : 'text-green-700'}`}>
                    {imageUrlFailed
                      ? 'Image is attached but could not be previewed. It may still publish to LinkedIn. Remove it above if unintended.'
                      : 'Image will be published with this post on LinkedIn.'}
                  </span>
                </div>
              )}

              {/* Warning if token expired */}
              {isTeamConnected && isTeamExpired && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                  <span className="text-sm text-amber-700">
                    LinkedIn token expired. <Link to="/settings" className="underline font-medium">Reconnect in Settings</Link>.
                  </span>
                </div>
              )}

              {/* Publish Error */}
              {publishError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg break-words">
                  <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0" />
                  <span className="text-sm text-red-700">{formatUserFacingError(publishError)}</span>
                </div>
              )}

              {/* Publish Warning (e.g. image dropped) */}
              {publishWarning && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg break-words">
                  <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                  <span className="text-sm text-amber-700">{publishWarning}</span>
                </div>
              )}
            </div>
          )}

          {/* Review Status Actions */}
          {displayStatus === 'Review' && (
            <div className="space-y-4">
              {/* Approve — founder/admin only */}
              {canApprovePost && (
                <div className="space-y-3">
                  <button
                    onClick={handleApprove}
                    disabled={loading}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-green-600 rounded-lg hover:bg-green-700 disabled:opacity-50"
                  >
                    <CheckCircle className="h-4 w-4" />
                    Approve
                  </button>
                  {/* Feedback textarea for approval */}
                  <textarea
                    value={feedback}
                    onChange={(e) => setFeedback(e.target.value)}
                    rows={2}
                    placeholder="Add feedback (optional)..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                  />
                </div>
              )}

              {/* Revert actions — ALL roles */}
              <div className="pt-3 border-t border-gray-200 space-y-3">
                <p className="text-xs font-medium text-gray-500 uppercase tracking-wide">Revert Status</p>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    onClick={() => setShowRevertForm(prev => !prev)}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    To Drafting
                  </button>
                  <button
                    onClick={() => handleRevertStatus('Planned')}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                  >
                    <RotateCcw className="h-4 w-4" />
                    To Planned
                  </button>
                </div>
                {showRevertForm && (
                  <div className="space-y-2">
                    <textarea
                      value={revertReason}
                      onChange={(e) => setRevertReason(e.target.value)}
                      rows={2}
                      placeholder="Reason for reverting (optional)..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    />
                    <button
                      onClick={() => handleRevertStatus('Drafting')}
                      disabled={loading}
                      className="w-full px-4 py-2 text-sm font-medium text-white bg-amber-600 rounded-lg hover:bg-amber-700 disabled:opacity-50"
                    >
                      Confirm Revert to Drafting
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Planned Status Actions */}
          {displayStatus === 'Planned' && (
            <div className="space-y-3">
              {canEditPost && (
                <button
                  onClick={() => handleRevertStatus('Drafting')}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 disabled:opacity-50"
                >
                  Start Drafting
                </button>
              )}
              {canMoveToReview && (
                <button
                  onClick={handleMoveToReview}
                  disabled={loading}
                  className="w-full px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  Move to Review
                </button>
              )}
            </div>
          )}

          {/* Drafting Status Actions */}
          {displayStatus === 'Drafting' && (
            <div className="space-y-3">
              {canMoveToReview && (
                <button
                  onClick={handleMoveToReview}
                  disabled={loading}
                  className="w-full px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50"
                >
                  Move to Review
                </button>
              )}
              {/* Revert — all roles */}
              <div className="pt-3 border-t border-gray-200">
                <button
                  onClick={() => handleRevertStatus('Planned')}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-gray-50 border border-gray-200 rounded-lg hover:bg-gray-100 disabled:opacity-50"
                >
                  <RotateCcw className="h-4 w-4" />
                  Revert to Planned
                </button>
              </div>
            </div>
          )}

          {/* Approved Status Actions */}
          {displayStatus === 'Approved' && (
            <div className="space-y-3">
              {/* Mark as Scheduled (without LinkedIn) */}
              {canManagePublishingStatus && (
                <button
                  onClick={handleMoveToScheduled}
                  disabled={loading || isPublishing}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-purple-700 bg-white border border-purple-300 rounded-lg hover:bg-purple-50 disabled:opacity-50 transition-colors"
                >
                  Mark as Scheduled
                </button>
              )}

              {/* Send Back Button for Approved status — all roles */}
              <div className="pt-3 border-t border-gray-200">
                <button
                  onClick={() => setShowSendBackForm(prev => !prev)}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100"
                >
                  <RotateCcw className="h-4 w-4" />
                  Send Back for Changes
                </button>
                {showSendBackForm && <div className="mt-3 space-y-2">
                  <textarea
                    value={sendBackFeedback}
                    onChange={(e) => setSendBackFeedback(e.target.value)}
                    rows={2}
                    placeholder="Reason for sending back (optional)..."
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                  />
                  <button
                    onClick={handleSendBack}
                    disabled={loading}
                    className="w-full px-4 py-2 text-sm font-medium text-white bg-amber-600 rounded-lg hover:bg-amber-700 disabled:opacity-50"
                  >
                    Confirm Send Back
                  </button>
                </div>}
              </div>
            </div>
          )}

          {displayStatus === 'Scheduled' && (
            <div className="space-y-3">
              {/* Auto-schedule indicator */}
              {post.auto_schedule_enabled && !post.linkedin_post_urn && (
                <div className={`flex items-start gap-2 p-3 rounded-lg ${
                  scheduleStatus === 'overdue' ? 'bg-amber-50 border border-amber-200' : 'bg-blue-50 border border-blue-200'
                }`}>
                  {scheduleStatus === 'overdue' ? (
                    <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  ) : scheduleStatus === 'pending' ? (
                    <Loader2 className="h-4 w-4 text-[#0a66c2] flex-shrink-0 mt-0.5 animate-spin" />
                  ) : (
                    <Linkedin className="h-4 w-4 text-[#0a66c2] flex-shrink-0 mt-0.5" />
                  )}
                  <div className={`text-sm ${scheduleStatus === 'overdue' ? 'text-amber-700' : 'text-blue-700'}`}>
                    <p className="font-medium">
                      {scheduleStatus === 'overdue'
                        ? 'Overdue — not yet auto-published'
                        : scheduleStatus === 'pending'
                        ? 'Publishing to LinkedIn...'
                        : 'Scheduled for LinkedIn'}
                    </p>
                    <p className="mt-0.5">
                      {scheduleStatus === 'overdue'
                        ? `Was scheduled for ${formatDate(post.post_date)} at ${formatTime(post.scheduled_time)} ${getTimezoneAbbreviation(post.timezone || 'America/New_York')}. You can publish it manually below.`
                        : scheduleStatus === 'pending'
                        ? `Scheduled for ${formatTime(post.scheduled_time)} ${getTimezoneAbbreviation(post.timezone || 'America/New_York')}. This usually takes a moment.`
                        : `Will auto-publish on ${formatDate(post.post_date)} at ${formatTime(post.scheduled_time)} ${getTimezoneAbbreviation(post.timezone || 'America/New_York')}`}
                    </p>
                    {scheduleStatus === 'overdue' && post.post_failure_reason && (
                      <p className="mt-1 text-red-700 font-medium break-words">Last error: {formatUserFacingError(post.post_failure_reason)}</p>
                    )}
                    {scheduleStatus === 'overdue' && !post.post_failure_reason && (
                      <p className="mt-1 text-amber-600 text-xs">No publish attempt was recorded — verify the scheduled-publisher cron job is active in your Supabase dashboard.</p>
                    )}
                  </div>
                </div>
              )}

              {/* Recovery banner: post is on LinkedIn but status is still Scheduled */}
              {post.linkedin_post_urn && (
                <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                  <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-700">
                    <p className="font-medium">Published on LinkedIn but status was not updated</p>
                    <p className="mt-0.5">This post was successfully published to LinkedIn, but the app status is still &ldquo;Scheduled.&rdquo; Click &ldquo;Mark as Posted&rdquo; below to fix this.</p>
                  </div>
                </div>
              )}

              {/* Publish Error */}
              {publishError && (
                <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg break-words">
                  <AlertTriangle className="h-4 w-4 text-red-600 flex-shrink-0" />
                  <span className="text-sm text-red-700">{formatUserFacingError(publishError)}</span>
                </div>
              )}

              {/* Publish Warning (e.g. image dropped) */}
              {publishWarning && (
                <div className="flex items-center gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg break-words">
                  <AlertTriangle className="h-4 w-4 text-amber-600 flex-shrink-0" />
                  <span className="text-sm text-amber-700">{publishWarning}</span>
                </div>
              )}

              {/* Publish Now — for overdue scheduled posts or manual trigger */}
              {post.auto_schedule_enabled && !post.linkedin_post_urn && canPublishToLinkedIn && canPublishLinkedIn && (
                <button
                  onClick={handlePublishScheduledNow}
                  disabled={loading || isPublishing}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0a66c2] rounded-lg hover:bg-[#004182] disabled:opacity-50 transition-colors"
                >
                  {isPublishing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Publishing to LinkedIn...
                    </>
                  ) : (
                    <>
                      <Linkedin className="h-4 w-4" />
                      Publish to LinkedIn Now
                    </>
                  )}
                </button>
              )}

              {canManagePublishingStatus && (
                <button
                  onClick={handleMarkAsPosted}
                  disabled={loading}
                  className="w-full px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-lg hover:bg-indigo-700 disabled:opacity-50"
                >
                  Mark as Posted
                </button>
              )}

              {/* Cancel LinkedIn auto-schedule */}
              {post.auto_schedule_enabled && !post.linkedin_post_urn && canScheduleLinkedIn && (
                <button
                  onClick={handleCancelAutoSchedule}
                  disabled={loading}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-red-700 bg-white border border-red-300 rounded-lg hover:bg-red-50 disabled:opacity-50 transition-colors"
                >
                  Cancel LinkedIn Schedule
                </button>
              )}

              {/* Send Back Button for Scheduled status — all roles (only if not yet posted to LinkedIn) */}
              {!post.linkedin_post_urn && (
                <div className="pt-3 border-t border-gray-200">
                  <button
                    onClick={() => setShowSendBackForm(prev => !prev)}
                    className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100"
                  >
                    <RotateCcw className="h-4 w-4" />
                    Send Back for Changes
                  </button>
                  {showSendBackForm && <div className="mt-3 space-y-2">
                    <textarea
                      value={sendBackFeedback}
                      onChange={(e) => setSendBackFeedback(e.target.value)}
                      rows={2}
                      placeholder="Reason for sending back (optional)..."
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-amber-500 focus:border-amber-500 text-sm"
                    />
                    <button
                      onClick={handleSendBack}
                      disabled={loading}
                      className="w-full px-4 py-2 text-sm font-medium text-white bg-amber-600 rounded-lg hover:bg-amber-700 disabled:opacity-50"
                    >
                      Confirm Send Back
                    </button>
                  </div>}
                </div>
              )}

              {/* Note if already posted to LinkedIn */}
              {post.linkedin_post_urn && (
                <div className="flex items-center gap-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <Linkedin className="h-4 w-4 text-blue-600 flex-shrink-0" />
                  <span className="text-sm text-blue-700">
                    Already published to LinkedIn
                  </span>
                </div>
              )}
            </div>
          )}

          {/* Edit Button */}
          {canEditPost && displayStatus !== 'Posted' && (
            <Link
              to={`/posts/${post.id}/edit`}
              className="mt-4 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              <Edit className="h-4 w-4" />
              Edit Post
            </Link>
          )}

          {/* Duplicate Button */}
          {canCreatePost && (
            <button
              onClick={handleDuplicate}
              disabled={duplicating}
              className="mt-2 w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
            >
              <Copy className="h-4 w-4" />
              {duplicating ? 'Duplicating...' : 'Duplicate Post'}
            </button>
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
            <div className="mt-2 p-3 bg-red-50 border border-red-200 rounded-lg break-words">
              <p className="text-sm text-red-700">{formatUserFacingError(deleteError)}</p>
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
    </div>
  )
}
