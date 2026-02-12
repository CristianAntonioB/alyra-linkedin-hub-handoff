/**
 * Repurpose Page (Phase 5)
 *
 * Dashboard for repurposing top-performing content.
 */

import { useState } from 'react'
import { Recycle, TrendingUp, Lightbulb, CheckCircle, RefreshCw } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { TopPerformersList, SuggestionCard } from '@/components/repurpose'
import {
  useTopPerformers,
  useRepurposeSuggestions,
  useRepurposeStats,
  acceptSuggestion,
  dismissSuggestion,
  revertSuggestion,
  completeSuggestion,
  createSuggestion,
} from '@/hooks/useRepurpose'
import { autoGenerateSuggestionsForTopPerformers } from '@/services/repurpose'
import type { RepurposeFormat, PostWithAnalytics } from '@/lib/types'

type ActiveTab = 'suggestions' | 'top-performers'
type StatusFilter = 'pending' | 'accepted' | 'completed' | null

export function Repurpose() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('suggestions')
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(null)
  const [generating, setGenerating] = useState(false)
  const [selectedPost, setSelectedPost] = useState<PostWithAnalytics | null>(null)
  const [showFormatPicker, setShowFormatPicker] = useState(false)

  const { topPerformers, loading: loadingPerformers } = useTopPerformers()
  const {
    suggestions,
    loading: loadingSuggestions,
    refetch: refetchSuggestions,
  } = useRepurposeSuggestions()
  const { stats, refetch: refetchStats } = useRepurposeStats()

  const handleGenerateSuggestions = async () => {
    setGenerating(true)
    try {
      const count = await autoGenerateSuggestionsForTopPerformers()
      if (count > 0) {
        refetchSuggestions()
        refetchStats()
      }
    } finally {
      setGenerating(false)
    }
  }

  const handleAccept = async (id: string) => {
    await acceptSuggestion(id)
    refetchSuggestions()
    refetchStats()
  }

  const handleDismiss = async (id: string) => {
    await dismissSuggestion(id)
    refetchSuggestions()
    refetchStats()
  }

  const handleRevert = async (id: string) => {
    await revertSuggestion(id)
    refetchSuggestions()
    refetchStats()
  }

  const handleComplete = async (id: string) => {
    await completeSuggestion(id)
    refetchSuggestions()
    refetchStats()
  }

  const handleCreateSuggestion = async (format: RepurposeFormat) => {
    if (!selectedPost) return

    await createSuggestion({
      source_post_id: selectedPost.id,
      suggested_format: format,
    })

    setSelectedPost(null)
    setShowFormatPicker(false)
    refetchSuggestions()
    setActiveTab('suggestions')
  }

  const handleSelectPost = (post: PostWithAnalytics) => {
    setSelectedPost(post)
    setShowFormatPicker(true)
  }

  // Filter suggestions by status
  const pendingSuggestions = suggestions.filter(s => s.status === 'pending')
  const acceptedSuggestions = suggestions.filter(s => s.status === 'accepted')
  const completedSuggestions = suggestions.filter(s => s.status === 'completed')

  return (
    <PageContainer
      title="Repurpose Engine"
      subtitle="Transform your best content into new formats"
      actions={
        <button
          onClick={handleGenerateSuggestions}
          disabled={generating}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors disabled:opacity-50"
        >
          {generating ? (
            <>
              <RefreshCw className="h-4 w-4 animate-spin" />
              Generating...
            </>
          ) : (
            <>
              <Lightbulb className="h-4 w-4" />
              Auto-Generate Suggestions
            </>
          )}
        </button>
      }
    >
      {/* Stats */}
      <div className="grid grid-cols-4 gap-4 mb-6">
        <div
          onClick={() => {
            setActiveTab('suggestions')
            setStatusFilter(prev => prev === 'pending' ? null : 'pending')
          }}
          role="button"
          tabIndex={0}
          className={`bg-white rounded-xl border shadow-card p-4 cursor-pointer hover:shadow-md transition-all ${
            statusFilter === 'pending' && activeTab === 'suggestions'
              ? 'border-amber-300 ring-2 ring-amber-200'
              : 'border-gray-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-100">
              <Lightbulb className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-gray-900">{stats.pending}</p>
              <p className="text-sm text-gray-500">Pending</p>
            </div>
          </div>
        </div>
        <div
          onClick={() => {
            setActiveTab('suggestions')
            setStatusFilter(prev => prev === 'accepted' ? null : 'accepted')
          }}
          role="button"
          tabIndex={0}
          className={`bg-white rounded-xl border shadow-card p-4 cursor-pointer hover:shadow-md transition-all ${
            statusFilter === 'accepted' && activeTab === 'suggestions'
              ? 'border-blue-300 ring-2 ring-blue-200'
              : 'border-gray-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100">
              <Recycle className="h-5 w-5 text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-gray-900">{stats.accepted}</p>
              <p className="text-sm text-gray-500">In Progress</p>
            </div>
          </div>
        </div>
        <div
          onClick={() => {
            setActiveTab('suggestions')
            setStatusFilter(prev => prev === 'completed' ? null : 'completed')
          }}
          role="button"
          tabIndex={0}
          className={`bg-white rounded-xl border shadow-card p-4 cursor-pointer hover:shadow-md transition-all ${
            statusFilter === 'completed' && activeTab === 'suggestions'
              ? 'border-green-300 ring-2 ring-green-200'
              : 'border-gray-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-100">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-gray-900">{stats.completed}</p>
              <p className="text-sm text-gray-500">Completed</p>
            </div>
          </div>
        </div>
        <div
          onClick={() => {
            setActiveTab('top-performers')
            setStatusFilter(null)
          }}
          role="button"
          tabIndex={0}
          className={`bg-white rounded-xl border shadow-card p-4 cursor-pointer hover:shadow-md transition-all ${
            activeTab === 'top-performers'
              ? 'border-purple-300 ring-2 ring-purple-200'
              : 'border-gray-100'
          }`}
        >
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-100">
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </div>
            <div>
              <p className="text-2xl font-semibold text-gray-900">{topPerformers.length}</p>
              <p className="text-sm text-gray-500">Top Performers</p>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => { setActiveTab('suggestions'); setStatusFilter(null) }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
            activeTab === 'suggestions'
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <Lightbulb className="h-4 w-4" />
          Suggestions
          {pendingSuggestions.length > 0 && (
            <span className="ml-1 px-2 py-0.5 text-xs rounded-full bg-white/20">
              {pendingSuggestions.length}
            </span>
          )}
        </button>
        <button
          onClick={() => { setActiveTab('top-performers'); setStatusFilter(null) }}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
            activeTab === 'top-performers'
              ? 'bg-primary text-white'
              : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
          }`}
        >
          <TrendingUp className="h-4 w-4" />
          Top Performers
        </button>
      </div>

      {/* Tab content */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
        {activeTab === 'suggestions' && (
          <>
            {loadingSuggestions ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : suggestions.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Lightbulb className="h-12 w-12 mx-auto mb-3 text-gray-300" />
                <p>No suggestions yet.</p>
                <p className="text-sm mt-1">
                  Click &ldquo;Auto-Generate Suggestions&rdquo; to analyze your top performers.
                </p>
              </div>
            ) : (
              <div className="space-y-6">
                {/* Active filter indicator */}
                {statusFilter && (
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-gray-500">
                      Showing: <span className="font-medium">{statusFilter === 'accepted' ? 'In Progress' : statusFilter.charAt(0).toUpperCase() + statusFilter.slice(1)}</span>
                    </span>
                    <button
                      onClick={() => setStatusFilter(null)}
                      className="text-sm text-primary hover:underline"
                    >
                      Show all
                    </button>
                  </div>
                )}

                {/* Pending */}
                {pendingSuggestions.length > 0 && (!statusFilter || statusFilter === 'pending') && (
                  <div>
                    <h3 className="font-medium text-gray-700 mb-3">
                      Pending ({pendingSuggestions.length})
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      {pendingSuggestions.map(s => (
                        <SuggestionCard
                          key={s.id}
                          suggestion={s}
                          onAccept={() => handleAccept(s.id)}
                          onDismiss={() => handleDismiss(s.id)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Accepted */}
                {acceptedSuggestions.length > 0 && (!statusFilter || statusFilter === 'accepted') && (
                  <div>
                    <h3 className="font-medium text-gray-700 mb-3">
                      In Progress ({acceptedSuggestions.length})
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      {acceptedSuggestions.map(s => (
                        <SuggestionCard
                          key={s.id}
                          suggestion={s}
                          onRevert={() => handleRevert(s.id)}
                          onComplete={() => handleComplete(s.id)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Completed */}
                {completedSuggestions.length > 0 && (!statusFilter || statusFilter === 'completed') && (
                  <div>
                    <h3 className="font-medium text-gray-700 mb-3">
                      Completed ({completedSuggestions.length})
                    </h3>
                    <div className="grid grid-cols-2 gap-4">
                      {completedSuggestions.map(s => (
                        <SuggestionCard key={s.id} suggestion={s} />
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </>
        )}

        {activeTab === 'top-performers' && (
          <>
            <p className="text-sm text-gray-500 mb-4">
              Click on a post to create a repurpose suggestion for it.
            </p>
            {loadingPerformers ? (
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            ) : (
              <TopPerformersList posts={topPerformers} onSelectPost={handleSelectPost} />
            )}
          </>
        )}
      </div>

      {/* Format picker modal */}
      {showFormatPicker && selectedPost && (
        <FormatPickerModal
          post={selectedPost}
          onSelect={handleCreateSuggestion}
          onClose={() => {
            setShowFormatPicker(false)
            setSelectedPost(null)
          }}
        />
      )}
    </PageContainer>
  )
}

function FormatPickerModal({
  post,
  onSelect,
  onClose,
}: {
  post: PostWithAnalytics
  onSelect: (format: RepurposeFormat) => void
  onClose: () => void
}) {
  const formats: { format: RepurposeFormat; label: string; description: string }[] = [
    {
      format: 'carousel',
      label: 'Carousel',
      description: 'Visual slides for LinkedIn',
    },
    {
      format: 'video_script',
      label: 'Video Script',
      description: '60-second talking head',
    },
    {
      format: 'thread',
      label: 'Thread',
      description: 'Twitter/X thread format',
    },
    {
      format: 'newsletter',
      label: 'Newsletter',
      description: 'Email newsletter article',
    },
    {
      format: 'blog',
      label: 'Blog Post',
      description: 'SEO-optimized blog article',
    },
  ]

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
      <div className="bg-white rounded-xl shadow-xl max-w-md w-full mx-4 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-2">Create Repurpose Suggestion</h3>
        <p className="text-sm text-gray-500 mb-4">
          For: <span className="font-medium">{post.topic}</span>
        </p>

        <div className="space-y-2">
          {formats.map(f => (
            <button
              key={f.format}
              onClick={() => onSelect(f.format)}
              className="w-full flex items-center justify-between p-3 rounded-lg border border-gray-200 hover:border-primary hover:bg-primary/5 transition-colors text-left"
            >
              <div>
                <p className="font-medium text-gray-900">{f.label}</p>
                <p className="text-sm text-gray-500">{f.description}</p>
              </div>
            </button>
          ))}
        </div>

        <button
          onClick={onClose}
          className="w-full mt-4 px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
