// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useMemo, useCallback, useEffect } from 'react'
import {
  Plus, Search, BookOpen, FileText, File, Image, Link2, Sparkles,
  LayoutGrid, List, ArrowUpDown,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { PageContainer } from '@/components/layout/PageContainer'
import { useKnowledgeBase } from '@/hooks/useKnowledgeBase'
import { deleteKBItem } from '@/services/knowledgeBase'
import { KBItemCard } from '@/components/knowledgeBase/KBItemCard'
import { KBItemRow } from '@/components/knowledgeBase/KBItemRow'
import { KBItemEditor } from '@/components/knowledgeBase/KBItemEditor'
import { KBItemViewer } from '@/components/knowledgeBase/KBItemViewer'
import { KBTagFilter } from '@/components/knowledgeBase/KBTagFilter'
import { SwipeFilePanel } from '@/components/swipe/SwipeFilePanel'
import { SwipeFileQuickAdd } from '@/components/swipe/SwipeFileQuickAdd'
import type { KnowledgeBaseItem, KBItemType } from '@/lib/types'

type TypeFilter = 'all' | KBItemType
type ViewMode = 'grid' | 'list'
type SortOption = 'newest' | 'oldest' | 'a-z' | 'z-a' | 'updated'

const typeFilterOptions: { value: TypeFilter; label: string; icon: typeof FileText }[] = [
  { value: 'all', label: 'All', icon: BookOpen },
  { value: 'text', label: 'Text', icon: FileText },
  { value: 'file', label: 'Files', icon: File },
  { value: 'image', label: 'Images', icon: Image },
  { value: 'link', label: 'Links', icon: Link2 },
]

const sortOptions: { value: SortOption; label: string }[] = [
  { value: 'newest', label: 'Newest first' },
  { value: 'oldest', label: 'Oldest first' },
  { value: 'a-z', label: 'A → Z' },
  { value: 'z-a', label: 'Z → A' },
  { value: 'updated', label: 'Recently updated' },
]

type ViewTab = 'library' | 'swipe'

const VIEW_MODE_KEY = 'kb-view-mode'

export function KnowledgeBase() {
  const { items, loading, error, refetch, favoriteIds, toggleFavorite } = useKnowledgeBase()

  // Tab state
  const [activeTab, setActiveTab] = useState<ViewTab>('library')

  // Local UI state
  const [searchQuery, setSearchQuery] = useState('')
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all')
  const [selectedTags, setSelectedTags] = useState<string[]>([])
  const [sortBy, setSortBy] = useState<SortOption>('newest')
  const [viewMode, setViewMode] = useState<ViewMode>(() => {
    const saved = localStorage.getItem(VIEW_MODE_KEY)
    return saved === 'list' ? 'list' : 'grid'
  })
  const [sortMenuOpen, setSortMenuOpen] = useState(false)

  // Persist view mode
  useEffect(() => {
    localStorage.setItem(VIEW_MODE_KEY, viewMode)
  }, [viewMode])

  // Modal state
  const [editorOpen, setEditorOpen] = useState(false)
  const [editingItem, setEditingItem] = useState<KnowledgeBaseItem | null>(null)
  const [viewingItem, setViewingItem] = useState<KnowledgeBaseItem | null>(null)
  const [deleteConfirm, setDeleteConfirm] = useState<KnowledgeBaseItem | null>(null)
  const [deleting, setDeleting] = useState(false)
  const [swipeAddOpen, setSwipeAddOpen] = useState(false)

  // Client-side filtering + sorting
  const filteredItems = useMemo(() => {
    let result = items

    // Type filter
    if (typeFilter !== 'all') {
      result = result.filter((item) => item.item_type === typeFilter)
    }

    // Tags filter
    if (selectedTags.length > 0) {
      result = result.filter((item) =>
        selectedTags.every((tag) => item.tags.includes(tag))
      )
    }

    // Search filter (now includes content_text)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      result = result.filter(
        (item) =>
          item.title.toLowerCase().includes(query) ||
          (item.description && item.description.toLowerCase().includes(query)) ||
          (item.content_text && item.content_text.toLowerCase().includes(query)) ||
          item.tags.some((tag) => tag.toLowerCase().includes(query))
      )
    }

    // Sort
    const sorted = [...result]
    switch (sortBy) {
      case 'oldest':
        sorted.sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
        break
      case 'a-z':
        sorted.sort((a, b) => a.title.localeCompare(b.title))
        break
      case 'z-a':
        sorted.sort((a, b) => b.title.localeCompare(a.title))
        break
      case 'updated':
        sorted.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime())
        break
      case 'newest':
      default:
        sorted.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
        break
    }

    // Favorites float to top
    sorted.sort((a, b) => {
      const aFav = favoriteIds.has(a.id) ? 1 : 0
      const bFav = favoriteIds.has(b.id) ? 1 : 0
      return bFav - aFav
    })

    return sorted
  }, [items, typeFilter, selectedTags, searchQuery, sortBy, favoriteIds])

  // Check if any filters are active
  const hasActiveFilters = typeFilter !== 'all' || selectedTags.length > 0 || searchQuery.trim().length > 0

  // Handlers
  const handleAdd = useCallback(() => {
    setEditingItem(null)
    setEditorOpen(true)
  }, [])

  const handleView = useCallback((item: KnowledgeBaseItem) => {
    setViewingItem(item)
  }, [])

  const handleEdit = useCallback((item: KnowledgeBaseItem) => {
    setViewingItem(null)
    setEditingItem(item)
    setEditorOpen(true)
  }, [])

  const handleEditorSave = useCallback(() => {
    setEditorOpen(false)
    setEditingItem(null)
    refetch()
  }, [refetch])

  const handleEditorClose = useCallback(() => {
    setEditorOpen(false)
    setEditingItem(null)
  }, [])

  const handleDeleteRequest = useCallback((item: KnowledgeBaseItem) => {
    setDeleteConfirm(item)
  }, [])

  const handleDeleteConfirm = useCallback(async () => {
    if (!deleteConfirm) return
    setDeleting(true)
    try {
      await deleteKBItem(deleteConfirm.id, deleteConfirm.file_path)
      setDeleteConfirm(null)
      refetch()
    } catch {
      // Error is not surfaced to the user beyond the failed deletion
    } finally {
      setDeleting(false)
    }
  }, [deleteConfirm, refetch])

  const handleViewEdit = useCallback(() => {
    if (viewingItem) {
      handleEdit(viewingItem)
    }
  }, [viewingItem, handleEdit])

  // Loading skeleton
  const renderSkeleton = () => (
    <div className={cn(
      viewMode === 'grid'
        ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6'
        : 'flex flex-col gap-2'
    )}>
      {Array.from({ length: 6 }).map((_, i) => (
        <div
          key={i}
          className={cn(
            'animate-pulse bg-gray-100 rounded-xl',
            viewMode === 'grid' ? 'h-52' : 'h-14'
          )}
        />
      ))}
    </div>
  )

  // Empty state
  const renderEmpty = () => (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
        <BookOpen className="h-8 w-8 text-gray-400" />
      </div>
      <h3 className="text-base font-medium text-gray-900 mb-1">No items yet</h3>
      <p className="text-sm text-gray-500 mb-6 max-w-sm">
        Add your first knowledge base item to start building context for AI-powered content creation.
      </p>
      <button
        onClick={handleAdd}
        className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 inline-flex items-center gap-2"
      >
        <Plus className="h-4 w-4" />
        Add Item
      </button>
    </div>
  )

  // Filtered empty state (items exist but nothing matches filters)
  const renderFilteredEmpty = () => (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="h-16 w-16 rounded-full bg-gray-100 flex items-center justify-center mb-4">
        <Search className="h-8 w-8 text-gray-400" />
      </div>
      <h3 className="text-base font-medium text-gray-900 mb-1">No matching items</h3>
      <p className="text-sm text-gray-500">
        Try adjusting your search or filters.
      </p>
    </div>
  )

  return (
    <PageContainer
      title="Knowledge Base"
      subtitle="Upload stories, brand assets, and context for AI-powered content creation"
      actions={
        <div className="flex items-center gap-2">
          {activeTab === 'swipe' && (
            <button
              onClick={() => setSwipeAddOpen(true)}
              className="px-4 py-2 text-sm font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-lg hover:bg-amber-100 inline-flex items-center gap-2"
            >
              <Sparkles className="h-4 w-4" />
              Quick Add
            </button>
          )}
          <button
            onClick={handleAdd}
            className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 inline-flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Item
          </button>
        </div>
      }
    >
      <div className="space-y-5">
        {/* Tab Switcher */}
        <div className="flex gap-2 mb-1">
          <button
            onClick={() => setActiveTab('library')}
            className={cn(
              'inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-all',
              activeTab === 'library'
                ? 'bg-gradient-brand text-white shadow-sm'
                : 'bg-white text-gray-700 border border-gray-200 shadow-sm hover:border-primary/30 hover:text-primary'
            )}
          >
            <BookOpen className="h-4 w-4" />
            Library
          </button>
          <button
            onClick={() => setActiveTab('swipe')}
            className={cn(
              'inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium rounded-lg transition-all',
              activeTab === 'swipe'
                ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm'
                : 'bg-white text-gray-700 border border-gray-200 shadow-sm hover:border-primary/30 hover:text-primary'
            )}
          >
            <Sparkles className="h-4 w-4" />
            Swipe File
            {items.filter(i => i.is_swipe_file).length > 0 && (
              <span className={cn(
                'px-1.5 py-0.5 text-xs rounded-full',
                activeTab === 'swipe'
                  ? 'bg-white/20 text-white'
                  : 'bg-amber-100 text-amber-700'
              )}>
                {items.filter(i => i.is_swipe_file).length}
              </span>
            )}
          </button>
        </div>

        {activeTab === 'swipe' ? (
          <SwipeFilePanel
            items={items}
            loading={loading}
            onViewItem={handleView}
          />
        ) : (
        <>
        {/* Search + type filter + view/sort controls */}
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Search bar */}
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search knowledge base..."
              className="w-full pl-9 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-accent-500 focus:border-accent-500 text-sm"
            />
          </div>

          {/* Type filter buttons */}
          <div className="flex gap-1 shrink-0">
            {typeFilterOptions.map((opt) => {
              const Icon = opt.icon
              const isActive = typeFilter === opt.value
              return (
                <button
                  key={opt.value}
                  onClick={() => setTypeFilter(opt.value)}
                  className={cn(
                    'inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium rounded-lg border transition-colors',
                    isActive
                      ? 'bg-primary-50 text-primary-700 border-primary-300'
                      : 'bg-white text-gray-600 border-gray-300 hover:bg-gray-50'
                  )}
                >
                  <Icon className="h-4 w-4" />
                  <span className="hidden sm:inline">{opt.label}</span>
                </button>
              )
            })}
          </div>
        </div>

        {/* Tag filter + view/sort controls */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            <KBTagFilter
              items={items}
              selectedTags={selectedTags}
              onTagsChange={setSelectedTags}
            />
          </div>

          {/* View mode + sort */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Sort dropdown */}
            <div className="relative">
              <button
                onClick={() => setSortMenuOpen((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-sm font-medium text-gray-600 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <ArrowUpDown className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">
                  {sortOptions.find(o => o.value === sortBy)?.label}
                </span>
              </button>

              {sortMenuOpen && (
                <>
                  <div className="fixed inset-0 z-10" onClick={() => setSortMenuOpen(false)} />
                  <div className="absolute right-0 top-full mt-1 w-44 bg-white rounded-lg border border-gray-200 shadow-lg z-20 py-1">
                    {sortOptions.map((opt) => (
                      <button
                        key={opt.value}
                        onClick={() => {
                          setSortBy(opt.value)
                          setSortMenuOpen(false)
                        }}
                        className={cn(
                          'w-full px-3 py-1.5 text-sm text-left hover:bg-gray-50',
                          sortBy === opt.value ? 'text-primary-700 font-medium' : 'text-gray-700'
                        )}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* Grid/List toggle */}
            <div className="flex border border-gray-300 rounded-lg overflow-hidden">
              <button
                onClick={() => setViewMode('grid')}
                className={cn(
                  'p-2 transition-colors',
                  viewMode === 'grid'
                    ? 'bg-primary-50 text-primary-700'
                    : 'bg-white text-gray-500 hover:bg-gray-50'
                )}
                title="Grid view"
              >
                <LayoutGrid className="h-4 w-4" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={cn(
                  'p-2 transition-colors border-l border-gray-300',
                  viewMode === 'list'
                    ? 'bg-primary-50 text-primary-700'
                    : 'bg-white text-gray-500 hover:bg-gray-50'
                )}
                title="List view"
              >
                <List className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Results count */}
        {hasActiveFilters && items.length > 0 && (
          <p className="text-xs text-gray-500">
            Showing {filteredItems.length} of {items.length} items
          </p>
        )}

        {/* Error state */}
        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3">
            <p className="text-sm text-red-700">{error}</p>
          </div>
        )}

        {/* Content area */}
        {loading ? (
          renderSkeleton()
        ) : items.length === 0 ? (
          renderEmpty()
        ) : filteredItems.length === 0 ? (
          renderFilteredEmpty()
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredItems.map((item) => (
              <KBItemCard
                key={item.id}
                item={item}
                isFavorite={favoriteIds.has(item.id)}
                onView={handleView}
                onEdit={handleEdit}
                onDelete={handleDeleteRequest}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredItems.map((item) => (
              <KBItemRow
                key={item.id}
                item={item}
                isFavorite={favoriteIds.has(item.id)}
                onView={handleView}
                onEdit={handleEdit}
                onDelete={handleDeleteRequest}
                onToggleFavorite={toggleFavorite}
              />
            ))}
          </div>
        )}
        </>
        )}
      </div>

      {/* Swipe File Quick Add */}
      <SwipeFileQuickAdd
        isOpen={swipeAddOpen}
        onClose={() => setSwipeAddOpen(false)}
        onSaved={refetch}
      />

      {/* Editor modal */}
      {editorOpen && (
        <KBItemEditor
          item={editingItem}
          onSave={handleEditorSave}
          onClose={handleEditorClose}
        />
      )}

      {/* Viewer modal */}
      {viewingItem && (
        <KBItemViewer
          item={viewingItem}
          onClose={() => setViewingItem(null)}
          onEdit={handleViewEdit}
        />
      )}

      {/* Delete confirmation dialog */}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div
            className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            onClick={() => !deleting && setDeleteConfirm(null)}
          />
          <div className="relative bg-white rounded-lg shadow-xl w-full max-w-md mx-4 p-6">
            <h3 className="text-lg font-medium text-gray-900 mb-2">Delete Item</h3>
            <p className="text-sm text-gray-600 mb-6">
              Are you sure you want to delete &ldquo;{deleteConfirm.title}&rdquo;? This action cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteConfirm}
                disabled={deleting}
                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-lg hover:bg-red-700 disabled:opacity-50 inline-flex items-center gap-2"
              >
                {deleting && (
                  <span className="h-4 w-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                )}
                {deleting ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </PageContainer>
  )
}
