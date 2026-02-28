// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ExternalLink, Calendar, ChevronUp, ChevronDown, Image } from 'lucide-react'
import { PillarBadge } from './PillarBadge'
import { InlineStatusEditor } from './InlineStatusEditor'
import { PostActionMenu } from './PostActionMenu'
import { PostPreviewPopover } from './PostPreviewPopover'
import { HoverTooltip } from '@/components/common/HoverTooltip'
import { useAuth } from '@/hooks/useAuth'
import { formatDateSmart, truncate, isAtRisk } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'
import type { ColumnVisibility } from '@/lib/tableColumnVisibility'

type SortField = 'post_date' | 'topic' | 'status' | 'owner'
type SortDirection = 'asc' | 'desc'

interface PostTableProps {
  posts: PostWithRelations[]
  loading?: boolean
  selectedIds?: Set<string>
  onToggleSelect?: (id: string) => void
  onToggleSelectAll?: () => void
  onPostChanged?: () => void
  columnVisibility?: ColumnVisibility
}

const thClass = 'px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider'
const thSortable = `${thClass} cursor-pointer hover:text-gray-700`

export function PostTable({
  posts,
  loading,
  selectedIds,
  onToggleSelect,
  onToggleSelectAll,
  onPostChanged,
  columnVisibility,
}: PostTableProps) {
  const { canCreatePost, canDeletePost, canApprovePost, canManagePublishingStatus } = useAuth()
  const hasBulk = !!selectedIds && !!onToggleSelect && !!onToggleSelectAll
  const allSelected = hasBulk && posts.length > 0 && selectedIds!.size === posts.length
  const navigate = useNavigate()
  const [sortField, setSortField] = useState<SortField>('post_date')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')

  // Column visibility with defaults
  const cols = columnVisibility ?? { hook: true, pillar: true, stage: true, owner: true }

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'))
    } else {
      setSortField(field)
      setSortDirection('desc')
    }
  }

  const sortedPosts = useMemo(() => {
    return [...posts].sort((a, b) => {
      let comparison = 0
      switch (sortField) {
        case 'post_date':
          comparison = a.post_date.localeCompare(b.post_date)
          break
        case 'topic':
          comparison = a.topic.localeCompare(b.topic)
          break
        case 'status':
          comparison = a.status.localeCompare(b.status)
          break
        case 'owner':
          comparison = (a.owner?.name || '').localeCompare(b.owner?.name || '')
          break
      }
      return sortDirection === 'asc' ? comparison : -comparison
    })
  }, [posts, sortField, sortDirection])

  const SortIcon = ({ field }: { field: SortField }) => {
    if (sortField !== field) return null
    return sortDirection === 'asc'
      ? <ChevronUp className="h-3.5 w-3.5 inline ml-0.5" />
      : <ChevronDown className="h-3.5 w-3.5 inline ml-0.5" />
  }

  const handlePostChanged = () => onPostChanged?.()

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-100 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                {['', 'Date', 'Topic', 'Status', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {[1, 2, 3, 4, 5].map((i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-4" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-28" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-40" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-20" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-8" /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  if (posts.length === 0) {
    return (
      <div className="rounded-xl border border-gray-100 shadow-card overflow-hidden bg-white p-12 text-center animate-fade-in flex flex-col items-center justify-center">
        <div className="w-20 h-20 rounded-2xl bg-gradient-brand-subtle flex items-center justify-center mb-4">
          <Calendar className="h-10 w-10 text-primary-300" />
        </div>
        <p className="text-base font-medium text-gray-500 mb-3">No posts found</p>
        {canCreatePost && (
          <Link to="/posts/new" className="text-primary-600 font-medium hover:text-primary-700">
            Create your first post
          </Link>
        )}
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-gray-100 shadow-card">
      <div className="overflow-auto max-h-[calc(100vh-240px)] rounded-xl">
        <table className="min-w-full divide-y divide-gray-100">
          <thead className="bg-gray-50 sticky top-0 z-10 shadow-[0_1px_3px_rgba(0,0,0,0.06)]">
            <tr className="border-b-2 border-gray-200">
              {hasBulk && (
                <th className="px-3 py-3 w-10">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={onToggleSelectAll}
                    className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                  />
                </th>
              )}
              <th className={thSortable} onClick={() => handleSort('post_date')}>
                Date <SortIcon field="post_date" />
              </th>
              <th className={thSortable} onClick={() => handleSort('topic')}>
                Topic <SortIcon field="topic" />
              </th>
              {cols.hook && <th className={thClass}>Hook</th>}
              {cols.pillar && <th className={thClass}>Pillar</th>}
              {cols.stage && <th className={thClass}>Stage</th>}
              <th className={thSortable} onClick={() => handleSort('status')}>
                Status <SortIcon field="status" />
              </th>
              {cols.owner && (
                <th className={thSortable} onClick={() => handleSort('owner')}>
                  Owner <SortIcon field="owner" />
                </th>
              )}
              <th className={`${thClass} text-right`}>Actions</th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {sortedPosts.map((post) => {
              const atRisk = isAtRisk(post.post_date, post.status)
              return (
                <tr
                  key={post.id}
                  onClick={() => navigate(`/posts/${post.id}`)}
                  className={`cursor-pointer transition-colors duration-150 ${hasBulk && selectedIds!.has(post.id)
                    ? 'bg-primary-50/50 hover:bg-primary-50/70'
                    : atRisk
                      ? 'bg-amber-50/50 hover:bg-primary-50/70'
                      : 'hover:bg-primary-50/70'
                    }`}
                >
                  {hasBulk && (
                    <td className="px-3 py-3 w-10" onClick={(e) => e.stopPropagation()}>
                      <input
                        type="checkbox"
                        checked={selectedIds!.has(post.id)}
                        onChange={() => onToggleSelect!(post.id)}
                        className="h-4 w-4 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
                      />
                    </td>
                  )}
                  {/* Date (merged with day) */}
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {formatDateSmart(post.post_date)}
                  </td>
                  {/* Topic with preview popover */}
                  <td className="px-4 py-3 text-sm text-gray-900 max-w-xs">
                    <div className="flex items-center gap-2">
                      {atRisk && (
                        <span className="inline-block w-2 h-2 bg-amber-500 rounded-full flex-shrink-0" title="At Risk" />
                      )}
                      {post.image_path && (
                        <span title="Image attached" className="flex-shrink-0">
                          <Image className="h-3.5 w-3.5 text-sky-500" />
                        </span>
                      )}
                      <PostPreviewPopover post={post}>
                        <HoverTooltip text={post.topic} maxLength={40}>
                          <span className="hover:underline">{truncate(post.topic, 40)}</span>
                        </HoverTooltip>
                      </PostPreviewPopover>
                    </div>
                  </td>
                  {/* Hook */}
                  {cols.hook && (
                    <td className="px-4 py-3 text-sm text-gray-500 max-w-xs">
                      {post.hook ? (
                        <PostPreviewPopover post={post}>
                          <HoverTooltip text={post.hook} maxLength={50}>
                            <span className="hover:underline">{truncate(post.hook, 50)}</span>
                          </HoverTooltip>
                        </PostPreviewPopover>
                      ) : '-'}
                    </td>
                  )}
                  {/* Pillar */}
                  {cols.pillar && (
                    <td className="px-4 py-3 whitespace-nowrap">
                      {post.content_pillar ? (
                        <PillarBadge name={post.content_pillar.name} />
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                  )}
                  {/* Stage */}
                  {cols.stage && (
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                      {post.growth_loop ? `Stage ${post.growth_loop.stage_number}` : '-'}
                    </td>
                  )}
                  {/* Status (inline editor) */}
                  <td className="px-4 py-3 whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                    <InlineStatusEditor post={post} onStatusChanged={handlePostChanged} />
                  </td>
                  {/* Owner */}
                  {cols.owner && (
                    <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                      {post.owner?.name || '-'}
                    </td>
                  )}
                  {/* Actions */}
                  <td className="px-4 py-3 whitespace-nowrap text-right" onClick={(e) => e.stopPropagation()}>
                    <div className="flex items-center justify-end gap-2">
                      {post.draft_link && (
                        <a
                          href={post.draft_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-1 text-gray-400 hover:text-primary-600 rounded transition-colors duration-200"
                          title="View inspiration"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <PostActionMenu
                        post={post}
                        onPostChanged={handlePostChanged}
                        canCreatePost={canCreatePost}
                        canDeletePost={canDeletePost}
                        canApprovePost={canApprovePost}
                        canManagePublishingStatus={canManagePublishingStatus}
                      />
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
