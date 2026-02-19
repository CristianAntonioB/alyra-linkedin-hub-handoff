import { useState, useEffect, useMemo, useRef } from 'react'
import { flushSync } from 'react-dom'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useReferenceData, createPost, updatePost } from '@/hooks/usePosts'
import { usePostFramework } from '@/hooks/usePostFrameworks'
import { useUnsavedChanges } from '@/hooks/useUnsavedChanges'
import { useLinkedInConnection } from '@/hooks/useLinkedInConnection'
import { PostContentEditor } from '@/components/posts/PostContentEditor'
import { FrameworkPicker } from '@/components/posts/FrameworkPicker'
import { UnsavedChangesDialog } from '@/components/common/UnsavedChangesDialog'
import { ConfirmLinkedInDialog } from '@/components/common/ConfirmLinkedInDialog'
import { linkChatSessionToPost } from '@/hooks/useAIChat'
import { publishPostNow, enableAutoSchedule } from '@/services/linkedin'
import { updatePostStatus } from '@/hooks/useStatusUpdate'
import { FileText, Calendar, Target, Layers, Sparkles, Loader2, Linkedin } from 'lucide-react'
import { cn, cardBase, formatDate, formatTime } from '@/lib/utils'
import { US_TIMEZONE_OPTIONS, detectUserTimezone, toUTCDate, getTimezoneAbbreviation } from '@/lib/timezone'
import { uploadPostImage, getPostImageUrl, deletePostImage } from '@/services/postImages'
import { useRemixGeneration } from '@/hooks/useRemixGeneration'
import RemixDropdown from '@/components/posts/RemixDropdown'
import type { RemixMode } from '@/services/ai/remixService'
import type { Post, PostStatus, CTAType, CTATypeInfo, PostFramework, KnowledgeBaseItem } from '@/lib/types'

type LinkedInMode = 'save_only' | 'schedule' | 'publish_now'

/** Round a "HH:MM" time string to the nearest 5-minute mark to align with the cron schedule. */
function roundToFiveMinutes(time: string): string {
  const [h, m] = time.split(':').map(Number)
  if (isNaN(h) || isNaN(m)) return time
  const rounded = Math.round(m / 5) * 5
  const mins = rounded % 60
  const hours = (h + Math.floor(rounded / 60)) % 24
  return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`
}

const HOURS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]

/** Parse "HH:MM" (24h) into { hour12, minute, ampm } for the three-select UI. */
function parse24to12(time: string): { hour12: number; minute: number; ampm: 'AM' | 'PM' } {
  const [h, m] = time.split(':').map(Number)
  const hour24 = isNaN(h) ? 9 : h
  const minute = isNaN(m) ? 0 : m
  return { hour12: hour24 % 12 || 12, minute, ampm: hour24 >= 12 ? 'PM' : 'AM' }
}

/** Convert { hour12, minute, ampm } back to "HH:MM" (24h) for storage. */
function to24(hour12: number, minute: number, ampm: 'AM' | 'PM'): string {
  let h = hour12 % 12
  if (ampm === 'PM') h += 12
  return `${String(h).padStart(2, '0')}:${String(minute).padStart(2, '0')}`
}

interface PostFormProps {
  post?: Post
  mode: 'create' | 'edit'
}

const CTA_TYPE_INFO: CTATypeInfo[] = [
  { type: 'Question', label: 'Question', description: 'End with a thought-provoking question to spark comments', exampleCopy: 'What has been your experience with...?', bestFor: 'Thought leadership, community building' },
  { type: 'DM', label: 'DM', description: 'Invite readers to send you a direct message', exampleCopy: 'DM me "GUIDE" to get the full breakdown', bestFor: 'Lead generation, high-value offers' },
  { type: 'Comment', label: 'Comment', description: 'Ask readers to share their opinion in the comments', exampleCopy: 'Drop a comment below with your #1 tip', bestFor: 'Engagement boost, algorithm visibility' },
  { type: 'Link', label: 'Link', description: 'Direct readers to an external resource or landing page', exampleCopy: 'Grab the full checklist here: [link]', bestFor: 'Traffic driving, lead magnets' },
  { type: 'Poll', label: 'Poll', description: 'Create an interactive poll for quick audience engagement', exampleCopy: 'Vote below — which approach do you prefer?', bestFor: 'Market research, easy engagement' },
  { type: 'None', label: 'None', description: 'No explicit call-to-action', exampleCopy: '', bestFor: 'Storytelling, brand awareness' },
]

export function PostForm({ post, mode }: PostFormProps) {
  const navigate = useNavigate()
  const { profile, canPublishLinkedIn, canScheduleLinkedIn } = useAuth()
  const { contentPillars, postTypes, growthLoopStages, leadMagnets, loading: refLoading } = useReferenceData()

  const [saving, setSaving] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showFrameworkPicker, setShowFrameworkPicker] = useState(false)
  const [selectedFramework, setSelectedFramework] = useState<PostFramework | null>(null)
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string | null>(null)
  const [uploadingImage, setUploadingImage] = useState(false)
  const [showRemixDropdown, setShowRemixDropdown] = useState(false)
  const [isPublishing, setIsPublishing] = useState(false)
  const [activeLinkedInMode, setActiveLinkedInMode] = useState<LinkedInMode>('save_only')
  const [, setPublishError] = useState<string | null>(null)
  const [, setPublishWarning] = useState<string | null>(null)
  const [pendingLinkedInMode, setPendingLinkedInMode] = useState<'publish_now' | 'schedule' | null>(null)
  const chatSessionIdRef = useRef<string | null>(post?.ai_chat_session_id || null)

  const [selectedKBItems, setSelectedKBItems] = useState<KnowledgeBaseItem[]>([])

  const { isTeamConnected, isTeamExpired, isOAuthReady } = useLinkedInConnection()
  const remix = useRemixGeneration()

  // Load framework if editing a post that has one
  const { framework: loadedFramework } = usePostFramework(post?.framework_id)
  useEffect(() => {
    if (loadedFramework && !selectedFramework) {
      setSelectedFramework(loadedFramework)
    }
  }, [loadedFramework, selectedFramework])

  const [formData, setFormData] = useState({
    post_date: post?.post_date || new Date().toISOString().split('T')[0],
    scheduled_time: roundToFiveMinutes(post?.scheduled_time || '09:00'),
    topic: post?.topic || '',
    hook: post?.hook || '',
    content_body: post?.content_body || '',
    content_pillar_id: post?.content_pillar_id || null,
    post_type_id: post?.post_type_id || null,
    growth_loop_stage: post?.growth_loop_stage || null,
    cta_type: post?.cta_type || 'Question' as CTAType,
    cta_link: post?.cta_link || '',
    lead_magnet_id: post?.lead_magnet_id || null,
    draft_link: post?.draft_link || '',
    experiment_tag: post?.experiment_tag || '',
    status: (post?.status || 'Planned') as PostStatus,
    owner_id: post?.owner_id || profile?.id || null,
    framework_id: post?.framework_id || null as string | null,
    image_path: post?.image_path || null as string | null,
    timezone: post?.timezone || detectUserTimezone(),
  })

  useEffect(() => {
    if (!formData.owner_id && profile?.id) {
      setFormData(prev => ({ ...prev, owner_id: profile.id }))
    }
  }, [profile?.id, formData.owner_id])

  const initialData = useMemo(() => ({
    post_date: post?.post_date || new Date().toISOString().split('T')[0],
    scheduled_time: roundToFiveMinutes(post?.scheduled_time || '09:00'),
    topic: post?.topic || '',
    hook: post?.hook || '',
    content_body: post?.content_body || '',
    content_pillar_id: post?.content_pillar_id || null,
    post_type_id: post?.post_type_id || null,
    growth_loop_stage: post?.growth_loop_stage || null,
    cta_type: post?.cta_type || 'Question',
    cta_link: post?.cta_link || '',
    lead_magnet_id: post?.lead_magnet_id || null,
    draft_link: post?.draft_link || '',
    experiment_tag: post?.experiment_tag || '',
    status: post?.status || 'Planned',
    owner_id: post?.owner_id || profile?.id || null,
    framework_id: post?.framework_id || null,
    image_path: post?.image_path || null,
    timezone: post?.timezone || detectUserTimezone(),
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }), [post?.id, profile?.id])

  const { isDirty, blocker, confirmNavigation, cancelNavigation } = useUnsavedChanges({
    formData,
    initialData,
    enabled: !saved,
  })

  // Load existing image signed URL when editing
  useEffect(() => {
    if (post?.image_path) {
      getPostImageUrl(post.image_path).then(setImagePreviewUrl).catch(console.error)
    }
  }, [post?.image_path])

  const handleImageSelect = async (file: File) => {
    // Use data URL instead of blob URL (CSP blocks blob: but allows data:)
    const reader = new FileReader()
    reader.onload = () => setImagePreviewUrl(reader.result as string)
    reader.readAsDataURL(file)

    setUploadingImage(true)

    try {
      const userId = profile?.id
      if (!userId) throw new Error('Not authenticated')
      const path = await uploadPostImage(file, userId)
      setFormData(prev => ({ ...prev, image_path: path }))
    } catch (err) {
      console.error('[PostForm] Image upload failed:', err)
      setError(err instanceof Error ? err.message : 'Failed to upload image')
      setImagePreviewUrl(null)
    } finally {
      setUploadingImage(false)
    }
  }

  const handleImageRemove = async () => {
    if (formData.image_path) {
      await deletePostImage(formData.image_path)
    }
    setImagePreviewUrl(null)
    setFormData(prev => ({ ...prev, image_path: null }))
  }

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    // Snap scheduled_time to 5-minute intervals to match cron schedule
    const finalValue = name === 'scheduled_time' && value ? roundToFiveMinutes(value) : value
    setFormData((prev) => ({
      ...prev,
      [name]: finalValue === '' ? null : finalValue,
    }))
  }

  const handleRemixClick = async () => {
    const url = formData.draft_link
    if (!url) return

    remix.clearError()

    // If we already have context for this URL, show dropdown immediately
    if (remix.urlContext) {
      setShowRemixDropdown(true)
      return
    }

    // Otherwise extract URL first, then show dropdown
    await remix.extractUrl(url)
    // extractUrl sets urlContext on success — show dropdown after
    setShowRemixDropdown(true)
  }

  const handleRemixSelect = async (mode: RemixMode) => {
    const kbContext = selectedKBItems.length > 0
      ? selectedKBItems
          .map(item => item.content_text || '')
          .filter(Boolean)
          .join('\n\n---\n\n')
          .substring(0, 4000)
      : undefined

    const result = await remix.generateRemix(mode, {
      topic: formData.topic || undefined,
      kbContext: kbContext || undefined,
    })
    if (result) {
      setFormData(prev => ({
        ...prev,
        hook: result.hook,
        content_body: result.body,
      }))
    }
  }

  // LinkedIn publishing derived values
  const hasLinkedInContent = !!(formData.hook || formData.content_body)
  const canPublishToLinkedIn = isTeamConnected && !isTeamExpired && hasLinkedInContent
  const showLinkedInOptions = isOAuthReady && !['Scheduled', 'Posted'].includes(formData.status) && (canPublishLinkedIn || canScheduleLinkedIn)

  // Determine if the scheduled date/time is in the past (or within 1 minute)
  const scheduledDateTimeUTC = formData.post_date && formData.scheduled_time
    ? toUTCDate(formData.post_date, formData.scheduled_time, formData.timezone)
    : new Date()
  const isScheduledInPast = scheduledDateTimeUTC <= new Date(Date.now() + 1 * 60 * 1000)

  const submitButtonText = useMemo(() => {
    if (saving && !isPublishing) return 'Saving...'
    if (saving && isPublishing) {
      return activeLinkedInMode === 'publish_now' ? 'Publishing...' : 'Scheduling...'
    }
    return mode === 'create' ? 'Create Post' : 'Save Changes'
  }, [saving, isPublishing, activeLinkedInMode, mode])

  const handleQuickSave = async () => {
    setSaving(true)
    setError(null)

    try {
      const saveData = {
        ...formData,
        status: formData.status,
        content_pillar_id: formData.content_pillar_id ? Number(formData.content_pillar_id) : null,
        post_type_id: formData.post_type_id ? Number(formData.post_type_id) : null,
        growth_loop_stage: formData.growth_loop_stage ? Number(formData.growth_loop_stage) : null,
      }

      if (mode === 'create') {
        const newPost = await createPost(saveData)
        if (chatSessionIdRef.current && newPost?.id) {
          linkChatSessionToPost(chatSessionIdRef.current, newPost.id).catch(err =>
            console.error('[PostForm] Failed to link chat session:', err)
          )
        }
      } else if (post) {
        const payload: Record<string, unknown> = {}
        for (const [key, value] of Object.entries(saveData)) {
          if (key in post && (post as Record<string, unknown>)[key] !== value) {
            payload[key] = value
          }
        }
        if (Object.keys(payload).length > 0) {
          await updatePost(post.id, payload as Parameters<typeof updatePost>[1])
        }
        if (chatSessionIdRef.current && !post.ai_chat_session_id) {
          linkChatSessionToPost(chatSessionIdRef.current, post.id).catch(err =>
            console.error('[PostForm] Failed to link chat session:', err)
          )
        }
      }

      flushSync(() => setSaved(true))
      confirmNavigation()
    } catch (err) {
      console.error('[PostForm] Quick save failed:', err)
      setError(err instanceof Error ? err.message : 'Failed to save post')
      cancelNavigation()
    } finally {
      setSaving(false)
    }
  }

  // Fast-track chain: valid transitions to reach Approved from any status
  const FAST_TRACK_TO_APPROVED: Record<PostStatus, PostStatus[]> = {
    Planned: ['Drafting', 'Review', 'Approved'],
    Drafting: ['Review', 'Approved'],
    Review: ['Approved'],
    Approved: [],
    Scheduled: [],
    Posted: [],
  }

  const handleSubmit = async (e: React.FormEvent, linkedInMode: LinkedInMode = 'save_only') => {
    e.preventDefault()
    setSaving(true)
    setActiveLinkedInMode(linkedInMode)
    setError(null)
    setPublishError(null)
    setPublishWarning(null)

    try {
      let postId: string | undefined
      if (mode === 'create') {
        const newPost = await createPost({
          ...formData,
          content_pillar_id: formData.content_pillar_id ? Number(formData.content_pillar_id) : null,
          post_type_id: formData.post_type_id ? Number(formData.post_type_id) : null,
          growth_loop_stage: formData.growth_loop_stage ? Number(formData.growth_loop_stage) : null,
        })
        postId = newPost?.id
        if (chatSessionIdRef.current && newPost?.id) {
          linkChatSessionToPost(chatSessionIdRef.current, newPost.id).catch(err =>
            console.error('[PostForm] Failed to link chat session:', err)
          )
        }
      } else if (post) {
        postId = post.id
        // Only send changed fields to minimize trigger overhead and payload size
        const castFormData = {
          ...formData,
          content_pillar_id: formData.content_pillar_id ? Number(formData.content_pillar_id) : null,
          post_type_id: formData.post_type_id ? Number(formData.post_type_id) : null,
          growth_loop_stage: formData.growth_loop_stage ? Number(formData.growth_loop_stage) : null,
        }
        const payload: Record<string, unknown> = {}
        for (const [key, value] of Object.entries(castFormData)) {
          if (key in post && (post as Record<string, unknown>)[key] !== value) {
            payload[key] = value
          }
        }
        if (Object.keys(payload).length > 0) {
          await updatePost(post.id, payload as Parameters<typeof updatePost>[1])
        }
        if (chatSessionIdRef.current && !post.ai_chat_session_id) {
          linkChatSessionToPost(chatSessionIdRef.current, post.id).catch(err =>
            console.error('[PostForm] Failed to link chat session:', err)
          )
        }
      }

      // LinkedIn publish/schedule flow
      if (linkedInMode !== 'save_only' && postId && profile) {
        setIsPublishing(true)

        // Chain through valid status transitions to reach Approved
        const chain = FAST_TRACK_TO_APPROVED[formData.status] || []
        let currentStatus = formData.status
        for (const nextStatus of chain) {
          await updatePostStatus({ postId, currentStatus, newStatus: nextStatus, userId: profile.id })
          currentStatus = nextStatus
        }

        // Compose and save linkedin_post_content
        const linkedInContent = [formData.hook, formData.content_body].filter(Boolean).join('\n\n')
        await updatePost(postId, { linkedin_post_content: linkedInContent } as Parameters<typeof updatePost>[1])

        if (linkedInMode === 'publish_now') {
          // Approved → Scheduled, then publishPostNow handles Scheduled → Posted
          await updatePostStatus({ postId, currentStatus: 'Approved', newStatus: 'Scheduled', userId: profile.id })
          const result = await publishPostNow(postId)
          if (!result.success) {
            setPublishError(result.error || 'Failed to publish to LinkedIn')
            // Revert Scheduled → Approved so user can retry
            await updatePostStatus({ postId, currentStatus: 'Scheduled', newStatus: 'Approved', userId: profile.id })
            setIsPublishing(false)
            setSaving(false)
            return // Stay on form to show error
          }
          if (formData.image_path && result.imageIncluded === false) {
            setPublishWarning('Post published but image could not be uploaded.')
          }
        } else {
          // schedule mode: explicit status transition
          await updatePostStatus({ postId, currentStatus: 'Approved', newStatus: 'Scheduled', userId: profile.id })

          if (isScheduledInPast) {
            // Time already passed — publish immediately instead of waiting for cron
            const result = await publishPostNow(postId)
            if (!result.success) {
              setPublishError(result.error || 'Failed to publish to LinkedIn')
              await updatePostStatus({ postId, currentStatus: 'Scheduled', newStatus: 'Approved', userId: profile.id })
              setIsPublishing(false)
              setSaving(false)
              return
            }
            if (formData.image_path && result.imageIncluded === false) {
              setPublishWarning('Post published but image could not be uploaded.')
            }
          } else {
            // Future time — flag for cron-based publishing
            const success = await enableAutoSchedule(postId)
            if (!success) {
              setPublishError('Failed to schedule for LinkedIn. The post was saved.')
              await updatePostStatus({ postId, currentStatus: 'Scheduled', newStatus: 'Approved', userId: profile.id })
              setIsPublishing(false)
              setSaving(false)
              return
            }
          }
        }

        setIsPublishing(false)
      }

      flushSync(() => setSaved(true))
      // Navigate to post detail if LinkedIn action taken, calendar otherwise
      if (linkedInMode !== 'save_only' && postId) {
        navigate(`/posts/${postId}`)
      } else {
        navigate(postId ? `/posts/${postId}` : '/calendar')
      }
    } catch (err) {
      console.error('[PostForm] Save failed:', err)
      setError(err instanceof Error ? err.message : 'Failed to save post')
      setIsPublishing(false)
    } finally {
      setSaving(false)
    }
  }

  // Find selected post type for structure template
  const selectedPostType = formData.post_type_id
    ? postTypes.find((t) => t.id === Number(formData.post_type_id))
    : null

  if (refLoading) {
    return (
      <div className="space-y-6">
        {[1, 2].map((i) => (
          <div key={i} className={cn(cardBase, 'animate-pulse p-6')}>
            <div className="h-5 bg-gray-100 rounded-lg w-32 mb-4" />
            <div className="grid grid-cols-2 gap-6">
              <div className="h-10 bg-gray-100 rounded-lg" />
              <div className="h-10 bg-gray-100 rounded-lg" />
            </div>
          </div>
        ))}
      </div>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      {error && (
        <div className="bg-red-50/80 border border-red-200/60 text-red-600 px-4 py-3 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Content Section */}
      <div className={cn(cardBase, 'p-6 border-t-2 border-t-primary-400/40 relative z-10')}>
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
          <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-primary-50 ring-1 ring-primary-100">
            <FileText className="h-4 w-4 text-primary-600" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 tracking-wide">Content</h3>
            <p className="text-xs text-gray-400 mt-0.5">Write and edit your post</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label htmlFor="topic" className="block text-xs font-medium text-gray-600 mb-1.5">
              Topic *
            </label>
            <input
              type="text"
              id="topic"
              name="topic"
              value={formData.topic}
              onChange={handleChange}
              required
              maxLength={100}
              placeholder="Enter post topic"
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
            />
          </div>

          {/* Framework Selector */}
          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label className="block text-sm font-medium text-gray-700">
                Post Framework
              </label>
              <button
                type="button"
                onClick={() => setShowFrameworkPicker(true)}
                className="flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-gray-500 bg-transparent border border-gray-200 rounded-md hover:bg-primary-50/50 hover:border-primary-300 hover:text-primary-600 transition-all duration-150"
              >
                <Layers className="h-3.5 w-3.5" />
                {selectedFramework ? 'Change Framework' : 'Choose Framework'}
              </button>
            </div>
            {selectedFramework ? (
              <div className="flex items-center gap-2 px-3 py-2 bg-amber-50/60 border border-amber-200/50 rounded-lg text-sm">
                <Layers className="h-4 w-4 text-amber-600 shrink-0" />
                <span className="font-medium text-amber-800">{selectedFramework.name}</span>
                <span className="text-amber-600">— {selectedFramework.description}</span>
              </div>
            ) : (
              <p className="text-xs text-gray-400">
                Optional — choose a framework to guide your post structure (AIDA, PAS, Story, etc.)
              </p>
            )}
          </div>

          <div className="md:col-span-2">
            <PostContentEditor
              hook={formData.hook || ''}
              onHookChange={(val) => setFormData(prev => ({ ...prev, hook: val }))}
              content={formData.content_body || ''}
              onContentChange={(val) => setFormData(prev => ({ ...prev, content_body: val }))}
              ctaType={formData.cta_type || undefined}
              disabled={false}
              topic={formData.topic}
              pillarName={
                formData.content_pillar_id
                  ? contentPillars.find(p => p.id === Number(formData.content_pillar_id))?.name || ''
                  : ''
              }
              postTypeName={
                formData.post_type_id
                  ? postTypes.find(t => t.id === Number(formData.post_type_id))?.name || ''
                  : ''
              }
              draftLink={formData.draft_link || ''}
              postId={post?.id}
              existingSessionId={post?.ai_chat_session_id}
              onSessionIdChange={(sid) => { chatSessionIdRef.current = sid }}
              selectedFramework={selectedFramework}
              onClearFramework={() => {
                setSelectedFramework(null)
                setFormData(prev => ({ ...prev, framework_id: null }))
              }}
              imagePreviewUrl={imagePreviewUrl}
              onImageSelect={handleImageSelect}
              onImageRemove={handleImageRemove}
              uploadingImage={uploadingImage}
              onKBItemsChange={setSelectedKBItems}
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="draft_link" className="block text-xs font-medium text-gray-600 mb-1.5">
              Inspiration Link (Optional)
            </label>
            <div className="relative flex gap-2">
              <input
                type="url"
                id="draft_link"
                name="draft_link"
                value={formData.draft_link || ''}
                onChange={(e) => {
                  handleChange(e)
                  // Clear cached URL context when input changes
                  remix.clearUrlContext()
                }}
                placeholder="Paste a LinkedIn post URL or any article to remix..."
                className="flex-1 px-3 py-2 bg-gray-50/50 border border-gray-200 rounded-lg text-sm placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-accent-500/30 focus:border-accent-400 transition-colors"
              />
              <button
                type="button"
                onClick={handleRemixClick}
                disabled={!formData.draft_link || remix.urlLoading || remix.remixLoading || (!remix.isConfigured && !remix.configLoading)}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg bg-accent-600 text-white hover:bg-accent-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200 whitespace-nowrap"
                title={!remix.isConfigured && !remix.configLoading ? 'Configure AI in Settings' : undefined}
              >
                {remix.urlLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Analyzing...
                  </>
                ) : remix.remixLoading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Generating...
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    Remix
                  </>
                )}
              </button>
              <RemixDropdown
                isOpen={showRemixDropdown && !remix.urlLoading && !!remix.urlContext}
                onClose={() => setShowRemixDropdown(false)}
                onSelect={handleRemixSelect}
              />
            </div>
            {remix.error && (
              <p className="mt-1.5 text-sm text-red-600">{remix.error}</p>
            )}
            {!remix.hasVoiceProfile && remix.isConfigured && (
              <p className="mt-1 text-xs text-gray-400">Tip: Analyze your voice in Settings for more authentic remixes</p>
            )}
          </div>
        </div>
      </div>

      {/* Scheduling Section */}
      <div className={cn(cardBase, 'p-6 border-t-2 border-t-purple-400/40')}>
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
          <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-purple-50 ring-1 ring-purple-100">
            <Calendar className="h-4 w-4 text-purple-600" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 tracking-wide">Scheduling</h3>
            <p className="text-xs text-gray-400 mt-0.5">When to publish</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <label htmlFor="post_date" className="block text-xs font-medium text-gray-600 mb-1.5">
              Post Date *
            </label>
            <input
              type="date"
              id="post_date"
              name="post_date"
              value={formData.post_date}
              onChange={handleChange}
              required
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">
              Scheduled Time
            </label>
            {(() => {
              const parsed = parse24to12(formData.scheduled_time || '09:00')
              const selectClass = 'flex-1 min-w-0 px-2 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150'
              const updateTime = (hour12: number, minute: number, ampm: 'AM' | 'PM') => {
                setFormData((prev) => ({ ...prev, scheduled_time: to24(hour12, minute, ampm) }))
              }
              return (
                <div className="flex items-center gap-1.5">
                  <select
                    value={parsed.hour12}
                    onChange={(e) => updateTime(Number(e.target.value), parsed.minute, parsed.ampm)}
                    className={selectClass}
                  >
                    {HOURS.map((h) => (
                      <option key={h} value={h}>{h}</option>
                    ))}
                  </select>
                  <span className="text-gray-400 font-medium">:</span>
                  <select
                    value={parsed.minute}
                    onChange={(e) => updateTime(parsed.hour12, Number(e.target.value), parsed.ampm)}
                    className={selectClass}
                  >
                    {MINUTES.map((m) => (
                      <option key={m} value={m}>{String(m).padStart(2, '0')}</option>
                    ))}
                  </select>
                  <select
                    value={parsed.ampm}
                    onChange={(e) => updateTime(parsed.hour12, parsed.minute, e.target.value as 'AM' | 'PM')}
                    className="w-[4.25rem] px-1.5 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
                  >
                    <option value="AM">AM</option>
                    <option value="PM">PM</option>
                  </select>
                </div>
              )
            })()}
          </div>

          <div>
            <label htmlFor="timezone" className="block text-xs font-medium text-gray-600 mb-1.5">
              Timezone
            </label>
            <select
              id="timezone"
              name="timezone"
              value={formData.timezone}
              onChange={handleChange}
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
            >
              {US_TIMEZONE_OPTIONS.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          </div>
        </div>

      </div>

      {/* Strategy Section */}
      <div className={cn(cardBase, 'p-6 border-t-2 border-t-emerald-400/40')}>
        <div className="flex items-center gap-3 mb-5 pb-4 border-b border-gray-100">
          <div className="flex items-center justify-center h-8 w-8 rounded-lg bg-emerald-50 ring-1 ring-emerald-100">
            <Target className="h-4 w-4 text-emerald-600" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-gray-900 tracking-wide">Strategy</h3>
            <p className="text-xs text-gray-400 mt-0.5">Targeting and engagement</p>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="content_pillar_id" className="block text-xs font-medium text-gray-600 mb-1.5">
              Content Pillar
            </label>
            <select
              id="content_pillar_id"
              name="content_pillar_id"
              value={formData.content_pillar_id || ''}
              onChange={handleChange}
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
            >
              <option value="">Select pillar</option>
              {contentPillars.map((pillar) => (
                <option key={pillar.id} value={pillar.id}>
                  {pillar.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="post_type_id" className="block text-xs font-medium text-gray-600 mb-1.5">
              Post Type
            </label>
            <select
              id="post_type_id"
              name="post_type_id"
              value={formData.post_type_id || ''}
              onChange={handleChange}
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
            >
              <option value="">Select type</option>
              {postTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            {selectedPostType?.structure_template && (
              <div className="mt-2 bg-gray-50/70 rounded-lg p-2.5 border border-gray-100">
                <p className="text-xs text-gray-600">{selectedPostType.structure_template}</p>
              </div>
            )}
          </div>

          <div>
            <label htmlFor="growth_loop_stage" className="block text-xs font-medium text-gray-600 mb-1.5">
              Growth Loop Stage
            </label>
            <select
              id="growth_loop_stage"
              name="growth_loop_stage"
              value={formData.growth_loop_stage || ''}
              onChange={handleChange}
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
            >
              <option value="">Select stage</option>
              {growthLoopStages.map((stage) => (
                <option key={stage.stage_number} value={stage.stage_number}>
                  {stage.stage_number}. {stage.stage_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="cta_type" className="block text-xs font-medium text-gray-600 mb-1.5">
              CTA Type
            </label>
            <select
              id="cta_type"
              name="cta_type"
              value={formData.cta_type || ''}
              onChange={handleChange}
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
            >
              {CTA_TYPE_INFO.map((cta) => (
                <option key={cta.type} value={cta.type}>
                  {cta.label}
                </option>
              ))}
            </select>
            {formData.cta_type && formData.cta_type !== 'None' && (() => {
              const ctaInfo = CTA_TYPE_INFO.find((c) => c.type === formData.cta_type)
              if (!ctaInfo) return null
              return (
                <div className="mt-2 bg-gray-50/70 rounded-lg p-2.5 border border-gray-100">
                  <p className="text-xs text-gray-600">{ctaInfo.description}</p>
                  {ctaInfo.exampleCopy && (
                    <p className="text-xs text-gray-400 mt-1 italic">e.g., &ldquo;{ctaInfo.exampleCopy}&rdquo;</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">Best for: {ctaInfo.bestFor}</p>
                </div>
              )
            })()}
          </div>

          {leadMagnets.length > 0 && (
            <div>
              <label htmlFor="lead_magnet_id" className="block text-xs font-medium text-gray-600 mb-1.5">
                Lead Magnet
              </label>
              <select
                id="lead_magnet_id"
                name="lead_magnet_id"
                value={formData.lead_magnet_id || ''}
                onChange={handleChange}
                className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
              >
                <option value="">None</option>
                {leadMagnets.map((magnet) => (
                  <option key={magnet.id} value={magnet.id}>
                    {magnet.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={leadMagnets.length > 0 ? '' : 'md:col-span-2'}>
            <label htmlFor="experiment_tag" className="block text-xs font-medium text-gray-600 mb-1.5">
              Experiment Tag
            </label>
            <input
              type="text"
              id="experiment_tag"
              name="experiment_tag"
              value={formData.experiment_tag || ''}
              onChange={handleChange}
              placeholder="e.g., Hook:Contrarian, Angle:AuditReadiness"
              className="w-full px-3 py-2.5 bg-white border border-gray-200 rounded-lg text-sm shadow-sm placeholder:text-gray-400 focus:bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-400 hover:border-gray-300 transition-all duration-150"
            />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-3 sticky bottom-0 z-10 -mx-1 px-4 py-3.5 mt-2 bg-white/85 backdrop-blur-xl rounded-xl border border-gray-200/60 shadow-lg">
        {isDirty && (
          <span className="flex items-center gap-1.5 text-xs text-amber-600 animate-fade-in mr-auto">
            <span className="h-2 w-2 rounded-full bg-amber-500" />
            Unsaved changes
          </span>
        )}
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="px-4 py-2 text-sm font-medium text-gray-600 bg-white/80 border border-gray-200 rounded-lg hover:bg-gray-50 hover:border-gray-300 transition-all duration-200"
        >
          Cancel
        </button>
        {showLinkedInOptions && (
          <>
            {canScheduleLinkedIn && (
              <button
                type="button"
                disabled={!canPublishToLinkedIn || saving || isPublishing}
                onClick={() => setPendingLinkedInMode('schedule')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-[#0a66c2] bg-white border border-[#0a66c2]/30 rounded-lg hover:bg-[#0a66c2]/5 hover:border-[#0a66c2]/50 disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
              >
                {saving && isPublishing && activeLinkedInMode === 'schedule' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Linkedin className="h-4 w-4" />
                )}
                {isScheduledInPast ? 'Schedule Now' : 'Schedule'}
              </button>
            )}
            {canPublishLinkedIn && (
              <button
                type="button"
                disabled={!canPublishToLinkedIn || saving || isPublishing}
                onClick={() => setPendingLinkedInMode('publish_now')}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#0a66c2] rounded-lg hover:bg-[#004182] shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
              >
                {saving && isPublishing && activeLinkedInMode === 'publish_now' ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Linkedin className="h-4 w-4" />
                )}
                Publish Now
              </button>
            )}
          </>
        )}
        <button
          type="submit"
          disabled={saving || isPublishing}
          className="inline-flex items-center gap-2 px-5 py-2 text-sm font-medium text-white rounded-lg shadow-sm bg-gradient-brand hover:opacity-90 hover:shadow-glow-brand disabled:opacity-40 disabled:cursor-not-allowed transition-all duration-200"
        >
          {saving && !isPublishing && <Loader2 className="h-4 w-4 animate-spin" />}
          {submitButtonText}
        </button>
      </div>

      {/* Framework Picker Modal */}
      <FrameworkPicker
        isOpen={showFrameworkPicker}
        onClose={() => setShowFrameworkPicker(false)}
        onSelect={(fw) => {
          setSelectedFramework(fw)
          setFormData(prev => ({ ...prev, framework_id: fw?.id ?? null }))
          setShowFrameworkPicker(false)
        }}
        selectedFrameworkId={formData.framework_id}
      />

      {/* Unsaved Changes Guard */}
      <UnsavedChangesDialog
        isOpen={blocker.state === 'blocked'}
        onDiscard={confirmNavigation}
        onKeepEditing={cancelNavigation}
        onSave={handleQuickSave}
        saving={saving}
      />

      {/* LinkedIn Publish/Schedule Confirmation */}
      <ConfirmLinkedInDialog
        mode={pendingLinkedInMode}
        postTopic={formData.topic}
        scheduledDateLabel={
          !isScheduledInPast && formData.post_date
            ? `${formatDate(formData.post_date)} at ${formatTime(formData.scheduled_time)} ${getTimezoneAbbreviation(formData.timezone)}`
            : undefined
        }
        onCancel={() => setPendingLinkedInMode(null)}
        onConfirm={() => {
          const mode = pendingLinkedInMode
          setPendingLinkedInMode(null)
          if (mode) {
            handleSubmit(new Event('submit') as unknown as React.FormEvent, mode)
          }
        }}
      />
    </form>
  )
}
