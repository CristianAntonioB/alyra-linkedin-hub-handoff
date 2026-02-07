import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useReferenceData, createPost, updatePost } from '@/hooks/usePosts'
import { FileText, Calendar, Target } from 'lucide-react'
import type { Post, PostStatus, CTAType } from '@/lib/types'

interface PostFormProps {
  post?: Post
  mode: 'create' | 'edit'
}

const CTA_TYPES: CTAType[] = ['Question', 'DM', 'Comment', 'Link', 'Poll', 'None']

export function PostForm({ post, mode }: PostFormProps) {
  const navigate = useNavigate()
  const { profile } = useAuth()
  const { contentPillars, postTypes, growthLoopStages, loading: refLoading } = useReferenceData()

  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    post_date: post?.post_date || new Date().toISOString().split('T')[0],
    scheduled_time: post?.scheduled_time || '09:00',
    topic: post?.topic || '',
    hook: post?.hook || '',
    content_body: post?.content_body || '',
    content_pillar_id: post?.content_pillar_id || null,
    post_type_id: post?.post_type_id || null,
    growth_loop_stage: post?.growth_loop_stage || null,
    cta_type: post?.cta_type || 'Question' as CTAType,
    cta_link: post?.cta_link || '',
    draft_link: post?.draft_link || '',
    experiment_tag: post?.experiment_tag || '',
    status: (post?.status || 'Planned') as PostStatus,
    owner_id: post?.owner_id || profile?.id || null,
  })

  // Character count for content body
  const contentBodyLength = formData.content_body?.length || 0
  const maxContentLength = 3000
  const getCharCountColor = () => {
    if (contentBodyLength > maxContentLength) return 'text-red-600'
    if (contentBodyLength > maxContentLength * 0.9) return 'text-orange-500'
    return 'text-gray-400'
  }

  useEffect(() => {
    if (!formData.owner_id && profile?.id) {
      setFormData(prev => ({ ...prev, owner_id: profile.id }))
    }
  }, [profile?.id, formData.owner_id])

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target
    setFormData((prev) => ({
      ...prev,
      [name]: value === '' ? null : value,
    }))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setSaving(true)
    setError(null)

    try {
      if (mode === 'create') {
        await createPost({
          ...formData,
          content_pillar_id: formData.content_pillar_id ? Number(formData.content_pillar_id) : null,
          post_type_id: formData.post_type_id ? Number(formData.post_type_id) : null,
          growth_loop_stage: formData.growth_loop_stage ? Number(formData.growth_loop_stage) : null,
        })
      } else if (post) {
        await updatePost(post.id, {
          ...formData,
          content_pillar_id: formData.content_pillar_id ? Number(formData.content_pillar_id) : null,
          post_type_id: formData.post_type_id ? Number(formData.post_type_id) : null,
          growth_loop_stage: formData.growth_loop_stage ? Number(formData.growth_loop_stage) : null,
        })
      }
      navigate('/calendar')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save post')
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
          <div key={i} className="animate-pulse bg-white rounded-xl border border-gray-100 shadow-card p-6">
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
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-xl">
          {error}
        </div>
      )}

      {/* Content Section */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-blue-50">
            <FileText className="h-4 w-4 text-blue-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900">Content</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="md:col-span-2">
            <label htmlFor="topic" className="block text-sm font-medium text-gray-700 mb-1">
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
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
            />
          </div>

          <div className="md:col-span-2">
            <label htmlFor="hook" className="block text-sm font-medium text-gray-700 mb-1">
              Hook (First Line)
            </label>
            <textarea
              id="hook"
              name="hook"
              value={formData.hook || ''}
              onChange={handleChange}
              rows={2}
              placeholder="The attention-grabbing first line of your post"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
            />
          </div>

          <div className="md:col-span-2">
            <div className="flex items-center justify-between mb-1">
              <label htmlFor="content_body" className="block text-sm font-medium text-gray-700">
                Post Content
              </label>
              <span className={`text-xs ${getCharCountColor()}`}>
                {contentBodyLength.toLocaleString()} / {maxContentLength.toLocaleString()}
              </span>
            </div>
            <textarea
              id="content_body"
              name="content_body"
              value={formData.content_body || ''}
              onChange={handleChange}
              rows={8}
              maxLength={maxContentLength}
              placeholder="Write the full content of your LinkedIn post here..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500 resize-y"
            />
          </div>

          <div>
            <label htmlFor="content_pillar_id" className="block text-sm font-medium text-gray-700 mb-1">
              Content Pillar
            </label>
            <select
              id="content_pillar_id"
              name="content_pillar_id"
              value={formData.content_pillar_id || ''}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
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
            <label htmlFor="post_type_id" className="block text-sm font-medium text-gray-700 mb-1">
              Post Type
            </label>
            <select
              id="post_type_id"
              name="post_type_id"
              value={formData.post_type_id || ''}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
            >
              <option value="">Select type</option>
              {postTypes.map((type) => (
                <option key={type.id} value={type.id}>
                  {type.name}
                </option>
              ))}
            </select>
            {selectedPostType?.structure_template && (
              <div className="mt-2 bg-gray-50 rounded-lg p-3">
                <p className="text-xs text-gray-600">{selectedPostType.structure_template}</p>
              </div>
            )}
          </div>

          <div className="md:col-span-2">
            <label htmlFor="draft_link" className="block text-sm font-medium text-gray-700 mb-1">
              External Draft Link (Optional)
            </label>
            <input
              type="url"
              id="draft_link"
              name="draft_link"
              value={formData.draft_link || ''}
              onChange={handleChange}
              placeholder="Google Docs, Notion, Confluence, or any URL..."
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
            />
          </div>
        </div>
      </div>

      {/* Scheduling Section */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-accent-50">
            <Calendar className="h-4 w-4 text-accent-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900">Scheduling</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="post_date" className="block text-sm font-medium text-gray-700 mb-1">
              Post Date *
            </label>
            <input
              type="date"
              id="post_date"
              name="post_date"
              value={formData.post_date}
              onChange={handleChange}
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
            />
          </div>

          <div>
            <label htmlFor="scheduled_time" className="block text-sm font-medium text-gray-700 mb-1">
              Scheduled Time
            </label>
            <input
              type="time"
              id="scheduled_time"
              name="scheduled_time"
              value={formData.scheduled_time || ''}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
            />
          </div>
        </div>
      </div>

      {/* Strategy Section */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="inline-flex items-center justify-center h-8 w-8 rounded-lg bg-purple-50">
            <Target className="h-4 w-4 text-purple-600" />
          </div>
          <h3 className="text-lg font-medium text-gray-900">Strategy</h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label htmlFor="growth_loop_stage" className="block text-sm font-medium text-gray-700 mb-1">
              Growth Loop Stage
            </label>
            <select
              id="growth_loop_stage"
              name="growth_loop_stage"
              value={formData.growth_loop_stage || ''}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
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
            <label htmlFor="cta_type" className="block text-sm font-medium text-gray-700 mb-1">
              CTA Type
            </label>
            <select
              id="cta_type"
              name="cta_type"
              value={formData.cta_type || ''}
              onChange={handleChange}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
            >
              {CTA_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="experiment_tag" className="block text-sm font-medium text-gray-700 mb-1">
              Experiment Tag
            </label>
            <input
              type="text"
              id="experiment_tag"
              name="experiment_tag"
              value={formData.experiment_tag || ''}
              onChange={handleChange}
              placeholder="e.g., Hook:Contrarian, Angle:AuditReadiness"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500"
            />
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex items-center justify-end gap-4">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors duration-200"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors duration-200"
        >
          {saving ? 'Saving...' : mode === 'create' ? 'Create Post' : 'Save Changes'}
        </button>
      </div>
    </form>
  )
}
