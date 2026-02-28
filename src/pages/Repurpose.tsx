// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Repurpose Page (Phase 5)
 *
 * Dashboard for repurposing top-performing content.
 */

import { useState } from 'react'
import { Recycle, TrendingUp, Lightbulb, CheckCircle, RefreshCw, ChevronRight } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { cn, cardBase } from '@/lib/utils'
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
          className={cn(
            'group relative bg-white rounded-xl border shadow-card p-4 cursor-pointer overflow-hidden',
            'transition-all duration-200 hover:shadow-card-hover hover:scale-[1.02]',
            statusFilter === 'pending' && activeTab === 'suggestions'
              ? 'border-amber-300 ring-2 ring-amber-200 shadow-[0_0_20px_rgba(245,158,11,0.10)]'
              : 'border-gray-200/80 hover:border-amber-200'
          )}
        >
          <div className={cn(
            'absolute top-0 left-0 right-0 h-1 rounded-t-xl transition-opacity',
            statusFilter === 'pending' && activeTab === 'suggestions'
              ? 'bg-amber-400 opacity-100'
              : 'bg-amber-300 opacity-0 group-hover:opacity-100'
          )} />
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-100">
              <Lightbulb className="h-5 w-5 text-amber-600" />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-semibold text-gray-900">{stats.pending}</p>
              <p className="text-sm text-gray-500">Pending</p>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-300 transition-all duration-200 group-hover:text-amber-500 group-hover:translate-x-0.5" />
          </div>
        </div>
        <div
          onClick={() => {
            setActiveTab('suggestions')
            setStatusFilter(prev => prev === 'accepted' ? null : 'accepted')
          }}
          role="button"
          tabIndex={0}
          className={cn(
            'group relative bg-white rounded-xl border shadow-card p-4 cursor-pointer overflow-hidden',
            'transition-all duration-200 hover:shadow-card-hover hover:scale-[1.02]',
            statusFilter === 'accepted' && activeTab === 'suggestions'
              ? 'border-blue-300 ring-2 ring-blue-200 shadow-[0_0_20px_rgba(59,130,246,0.10)]'
              : 'border-gray-200/80 hover:border-blue-200'
          )}
        >
          <div className={cn(
            'absolute top-0 left-0 right-0 h-1 rounded-t-xl transition-opacity',
            statusFilter === 'accepted' && activeTab === 'suggestions'
              ? 'bg-blue-400 opacity-100'
              : 'bg-blue-300 opacity-0 group-hover:opacity-100'
          )} />
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100">
              <Recycle className="h-5 w-5 text-blue-600" />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-semibold text-gray-900">{stats.accepted}</p>
              <p className="text-sm text-gray-500">In Progress</p>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-300 transition-all duration-200 group-hover:text-blue-500 group-hover:translate-x-0.5" />
          </div>
        </div>
        <div
          onClick={() => {
            setActiveTab('suggestions')
            setStatusFilter(prev => prev === 'completed' ? null : 'completed')
          }}
          role="button"
          tabIndex={0}
          className={cn(
            'group relative bg-white rounded-xl border shadow-card p-4 cursor-pointer overflow-hidden',
            'transition-all duration-200 hover:shadow-card-hover hover:scale-[1.02]',
            statusFilter === 'completed' && activeTab === 'suggestions'
              ? 'border-green-300 ring-2 ring-green-200 shadow-[0_0_20px_rgba(34,197,94,0.10)]'
              : 'border-gray-200/80 hover:border-green-200'
          )}
        >
          <div className={cn(
            'absolute top-0 left-0 right-0 h-1 rounded-t-xl transition-opacity',
            statusFilter === 'completed' && activeTab === 'suggestions'
              ? 'bg-green-400 opacity-100'
              : 'bg-green-300 opacity-0 group-hover:opacity-100'
          )} />
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-green-100">
              <CheckCircle className="h-5 w-5 text-green-600" />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-semibold text-gray-900">{stats.completed}</p>
              <p className="text-sm text-gray-500">Completed</p>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-300 transition-all duration-200 group-hover:text-green-500 group-hover:translate-x-0.5" />
          </div>
        </div>
        <div
          onClick={() => {
            setActiveTab('top-performers')
            setStatusFilter(null)
          }}
          role="button"
          tabIndex={0}
          className={cn(
            'group relative bg-white rounded-xl border shadow-card p-4 cursor-pointer overflow-hidden',
            'transition-all duration-200 hover:shadow-card-hover hover:scale-[1.02]',
            activeTab === 'top-performers'
              ? 'border-purple-300 ring-2 ring-purple-200 shadow-[0_0_20px_rgba(168,85,247,0.10)]'
              : 'border-gray-200/80 hover:border-purple-200'
          )}
        >
          <div className={cn(
            'absolute top-0 left-0 right-0 h-1 rounded-t-xl transition-opacity',
            activeTab === 'top-performers'
              ? 'bg-purple-400 opacity-100'
              : 'bg-purple-300 opacity-0 group-hover:opacity-100'
          )} />
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-purple-100">
              <TrendingUp className="h-5 w-5 text-purple-600" />
            </div>
            <div className="flex-1">
              <p className="text-2xl font-semibold text-gray-900">{topPerformers.length}</p>
              <p className="text-sm text-gray-500">Top Performers</p>
            </div>
            <ChevronRight className="h-4 w-4 text-gray-300 transition-all duration-200 group-hover:text-purple-500 group-hover:translate-x-0.5" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        <button
          onClick={() => { setActiveTab('suggestions'); setStatusFilter(null) }}
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all',
            activeTab === 'suggestions'
              ? 'bg-gradient-brand text-white shadow-sm'
              : 'bg-white text-gray-700 border border-gray-200 shadow-sm hover:border-primary/30 hover:text-primary'
          )}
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
          className={cn(
            'flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all',
            activeTab === 'top-performers'
              ? 'bg-gradient-brand text-white shadow-sm'
              : 'bg-white text-gray-700 border border-gray-200 shadow-sm hover:border-primary/30 hover:text-primary'
          )}
        >
          <TrendingUp className="h-4 w-4" />
          Top Performers
        </button>
      </div>

      {/* Tab content */}
      {activeTab === 'suggestions' && (
        <>
          {loadingSuggestions ? (
            <div className={cn(cardBase, 'p-6')}>
              <div className="flex items-center justify-center py-8">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary" />
              </div>
            </div>
          ) : suggestions.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              <Lightbulb className="h-12 w-12 mx-auto mb-3 text-gray-300" />
              <p className="font-medium text-gray-600">No suggestions yet</p>
              <p className="text-sm mt-1 max-w-sm mx-auto">
                Click &ldquo;Auto-Generate Suggestions&rdquo; to analyze your top performers
                and get repurposing ideas.
              </p>
            </div>
          ) : (
            <div className={cn(cardBase, 'p-6')}>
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

                {/* Empty filtered state */}
                {statusFilter && (
                  (statusFilter === 'pending' && pendingSuggestions.length === 0) ||
                  (statusFilter === 'accepted' && acceptedSuggestions.length === 0) ||
                  (statusFilter === 'completed' && completedSuggestions.length === 0)
                ) && (
                  <div className="text-center py-8 text-gray-500">
                    <p className="text-sm">
                      No {statusFilter === 'accepted' ? 'in-progress' : statusFilter} suggestions.
                    </p>
                    <button
                      onClick={() => setStatusFilter(null)}
                      className="mt-2 text-sm text-primary hover:underline"
                    >
                      Show all suggestions
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}
        </>
      )}

      {activeTab === 'top-performers' && (
        <div className={cn(cardBase, 'p-6')}>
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
        </div>
      )}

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
