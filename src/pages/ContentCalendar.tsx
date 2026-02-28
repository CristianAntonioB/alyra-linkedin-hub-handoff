// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useMemo } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Filter, Search, X, SlidersHorizontal } from 'lucide-react'
import { format, parseISO } from 'date-fns'
import { PageContainer } from '@/components/layout/PageContainer'
import { PostTable } from '@/components/posts/PostTable'
import { loadColumnVisibility, saveColumnVisibility } from '@/lib/tableColumnVisibility'
import type { ColumnKey, ColumnVisibility } from '@/lib/tableColumnVisibility'
import {
  CalendarViewToggle,
  MonthCalendarView,
  WeekCalendarView,
  DayCalendarView,
  AgendaView,
  KanbanView,
} from '@/components/calendar'
import type { CalendarView } from '@/components/calendar'
import { cn, cardBase } from '@/lib/utils'
import { usePosts, useReferenceData, deletePost } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'
import { updatePostStatus } from '@/hooks/useStatusUpdate'
import type { PostStatus, PostFilters } from '@/lib/types'

const STATUS_OPTIONS: PostStatus[] = ['Planned', 'Drafting', 'Review', 'Approved', 'Scheduled', 'Posted']

export function ContentCalendar() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { canCreatePost } = useAuth()
  const { contentPillars, growthLoopStages } = useReferenceData()

  const [showFilters, setShowFilters] = useState(false)
  const [showColumns, setShowColumns] = useState(false)
  const [columnVisibility, setColumnVisibility] = useState<ColumnVisibility>(loadColumnVisibility)

  // View state from URL params
  const viewParam = searchParams.get('view') as CalendarView | null
  const view: CalendarView = viewParam && ['table', 'month', 'week', 'day', 'agenda', 'kanban'].includes(viewParam)
    ? viewParam
    : 'table'

  // Selected date for calendar views
  const dateParam = searchParams.get('date')
  const selectedDate = dateParam ? parseISO(dateParam) : new Date()

  // Get filters from URL
  const filters: PostFilters = {
    status: (searchParams.get('status') as PostStatus) || null,
    contentPillarId: searchParams.get('pillar') ? Number(searchParams.get('pillar')) : null,
    growthLoopStage: searchParams.get('stage') ? Number(searchParams.get('stage')) : null,
  }

  const { posts, loading, refetch } = usePosts(filters)

  // Search state
  const [searchQuery, setSearchQuery] = useState('')

  // Client-side search filter across topic and hook
  const filteredPosts = useMemo(() => {
    if (!searchQuery.trim()) return posts
    const q = searchQuery.toLowerCase()
    return posts.filter(
      (p) =>
        p.topic.toLowerCase().includes(q) ||
        (p.hook && p.hook.toLowerCase().includes(q))
    )
  }, [posts, searchQuery])

  // Bulk selection state (table view only)
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set())
  const [showBulkStatusDropdown, setShowBulkStatusDropdown] = useState(false)
  const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false)

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  const toggleSelectAll = () => {
    if (selectedIds.size === filteredPosts.length) {
      setSelectedIds(new Set())
    } else {
      setSelectedIds(new Set(filteredPosts.map((p) => p.id)))
    }
  }

  const handleBulkStatusChange = async (newStatus: PostStatus) => {
    setShowBulkStatusDropdown(false)
    const selectedPosts = filteredPosts.filter((p) => selectedIds.has(p.id))
    try {
      await Promise.all(
        selectedPosts.map((p) =>
          updatePostStatus({
            postId: p.id,
            currentStatus: p.status,
            newStatus,
            userId: '', // RLS handles auth
          })
        )
      )
      setSelectedIds(new Set())
      refetch()
    } catch (err) {
      console.error('Bulk status change failed:', err)
    }
  }

  const handleBulkDelete = async () => {
    setBulkDeleteConfirm(false)
    try {
      await Promise.all([...selectedIds].map((id) => deletePost(id)))
      setSelectedIds(new Set())
      refetch()
    } catch (err) {
      console.error('Bulk delete failed:', err)
    }
  }

  const updateParam = (key: string, value: string | null) => {
    const newParams = new URLSearchParams(searchParams)
    if (value) {
      newParams.set(key, value)
    } else {
      newParams.delete(key)
    }
    setSearchParams(newParams)
  }

  const handleViewChange = (newView: CalendarView) => {
    updateParam('view', newView === 'table' ? null : newView)
  }

  const handleDateChange = (date: Date) => {
    updateParam('date', format(date, 'yyyy-MM-dd'))
  }

  const handleViewDay = (date: Date) => {
    const newParams = new URLSearchParams(searchParams)
    newParams.set('view', 'day')
    newParams.set('date', format(date, 'yyyy-MM-dd'))
    setSearchParams(newParams)
  }

  const clearFilters = () => {
    const newParams = new URLSearchParams()
    // Preserve view and date params
    if (searchParams.get('view')) newParams.set('view', searchParams.get('view')!)
    if (searchParams.get('date')) newParams.set('date', searchParams.get('date')!)
    setSearchParams(newParams)
    setSearchQuery('')
  }

  const hasActiveFilters = filters.status || filters.contentPillarId || filters.growthLoopStage || searchQuery.trim()

  return (
    <PageContainer
      title="Content Calendar"
      subtitle={searchQuery.trim() ? `${filteredPosts.length} of ${posts.length} posts` : `${posts.length} posts total`}
      actions={
        <div className="flex items-center gap-3">
          <CalendarViewToggle view={view} onViewChange={handleViewChange} />
          {canCreatePost && (
            <Link
              to="/posts/new"
              className="group inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-gradient-brand rounded-xl shadow-glow-brand hover:shadow-lg hover:scale-[1.03] active:scale-[0.98] transition-all duration-200"
            >
              <Plus className="h-4 w-4 transition-transform duration-200 group-hover:rotate-90" />
              Create Post
            </Link>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {/* Filter Bar */}
        <div className={cn(cardBase, 'p-4')}>
          <div className="flex items-center gap-4">
            {/* Search Input */}
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
              <input
                type="text"
                placeholder="Search by topic or hook..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-8 py-2 border border-gray-200 rounded-xl text-sm focus:ring-2 focus:ring-primary-500 focus:border-primary-500"
              />
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            <button
              onClick={() => setShowFilters(!showFilters)}
              className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
            >
              <Filter className="h-4 w-4" />
              Filters
              {hasActiveFilters && (
                <span className="ml-1 px-2 py-0.5 text-xs bg-primary-100 text-primary-700 rounded-full">
                  Active
                </span>
              )}
            </button>
            {view === 'table' && (
              <button
                onClick={() => setShowColumns(!showColumns)}
                className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Columns
                {Object.values(columnVisibility).some((v) => !v) && (
                  <span className="ml-0.5 px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
                    {Object.values(columnVisibility).filter(Boolean).length}/4
                  </span>
                )}
              </button>
            )}
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-sm text-gray-500 hover:text-gray-700 ml-auto"
              >
                Clear all
              </button>
            )}
          </div>

          {showFilters && (
            <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Status Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Status
                </label>
                <select
                  value={filters.status || ''}
                  onChange={(e) => updateParam('status', e.target.value || null)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                >
                  <option value="">All statuses</option>
                  {STATUS_OPTIONS.map((status) => (
                    <option key={status} value={status}>
                      {status}
                    </option>
                  ))}
                </select>
              </div>

              {/* Content Pillar Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Content Pillar
                </label>
                <select
                  value={filters.contentPillarId || ''}
                  onChange={(e) => updateParam('pillar', e.target.value || null)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                >
                  <option value="">All pillars</option>
                  {contentPillars.map((pillar) => (
                    <option key={pillar.id} value={pillar.id}>
                      {pillar.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Growth Loop Stage Filter */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Growth Loop Stage
                </label>
                <select
                  value={filters.growthLoopStage || ''}
                  onChange={(e) => updateParam('stage', e.target.value || null)}
                  className="w-full px-3 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                >
                  <option value="">All stages</option>
                  {growthLoopStages.map((stage) => (
                    <option key={stage.stage_number} value={stage.stage_number}>
                      Stage {stage.stage_number}: {stage.stage_name}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {view === 'table' && showColumns && (
            <div className="mt-4 flex items-center gap-6">
              <span className="text-xs font-medium text-gray-400 uppercase tracking-wider">Toggle columns</span>
              {(['hook', 'pillar', 'stage', 'owner'] as ColumnKey[]).map((key) => (
                <label key={key} className="flex items-center gap-2 text-sm text-gray-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={columnVisibility[key]}
                    onChange={() => {
                      const next = { ...columnVisibility, [key]: !columnVisibility[key] }
                      setColumnVisibility(next)
                      saveColumnVisibility(next)
                    }}
                    className="h-3.5 w-3.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                  {key.charAt(0).toUpperCase() + key.slice(1)}
                </label>
              ))}
            </div>
          )}
        </div>

        {/* Bulk Action Bar */}
        {view === 'table' && selectedIds.size > 0 && (
          <div className="bg-primary-50 border border-primary-200 rounded-xl p-3 flex items-center gap-3">
            <span className="text-sm font-medium text-primary-700">
              {selectedIds.size} post{selectedIds.size !== 1 ? 's' : ''} selected
            </span>
            <div className="relative">
              <button
                onClick={() => setShowBulkStatusDropdown(!showBulkStatusDropdown)}
                className="px-3 py-1.5 text-sm font-medium bg-white border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Change status
              </button>
              {showBulkStatusDropdown && (
                <div className="absolute top-full left-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 py-1 min-w-[140px]">
                  {STATUS_OPTIONS.map((status) => (
                    <button
                      key={status}
                      onClick={() => handleBulkStatusChange(status)}
                      className="block w-full text-left px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      {status}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <button
              onClick={() => setBulkDeleteConfirm(true)}
              className="px-3 py-1.5 text-sm font-medium text-red-600 bg-white border border-red-200 rounded-lg hover:bg-red-50 transition-colors"
            >
              Delete
            </button>
            <button
              onClick={() => setSelectedIds(new Set())}
              className="ml-auto text-sm text-primary-600 hover:text-primary-800"
            >
              Deselect all
            </button>
          </div>
        )}

        {/* Bulk Delete Confirmation Dialog */}
        {bulkDeleteConfirm && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center">
            <div className="bg-white rounded-xl shadow-lg p-6 max-w-sm mx-4">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Delete posts?</h3>
              <p className="text-sm text-gray-600 mb-4">
                Are you sure you want to delete {selectedIds.size} post{selectedIds.size !== 1 ? 's' : ''}? This action cannot be undone.
              </p>
              <div className="flex justify-end gap-3">
                <button
                  onClick={() => setBulkDeleteConfirm(false)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleBulkDelete}
                  className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Calendar Views */}
        {view === 'table' && (
          <PostTable
            posts={filteredPosts}
            loading={loading}
            selectedIds={selectedIds}
            onToggleSelect={toggleSelect}
            onToggleSelectAll={toggleSelectAll}
            onPostChanged={refetch}
            columnVisibility={columnVisibility}
          />
        )}

        {view === 'month' && (
          <MonthCalendarView
            posts={filteredPosts}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
            onViewDay={handleViewDay}
          />
        )}

        {view === 'week' && (
          <WeekCalendarView
            posts={filteredPosts}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
          />
        )}

        {view === 'day' && (
          <DayCalendarView
            posts={filteredPosts}
            selectedDate={selectedDate}
            onDateChange={handleDateChange}
          />
        )}

        {view === 'agenda' && <AgendaView posts={filteredPosts} />}

        {view === 'kanban' && <KanbanView posts={filteredPosts} onPostsChange={refetch} />}
      </div>
    </PageContainer>
  )
}
