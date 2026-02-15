import { useState, useMemo } from 'react'
import { useNavigate, Link } from 'react-router-dom'
import { ExternalLink, MoreHorizontal, Calendar, ChevronUp, ChevronDown } from 'lucide-react'
import { StatusBadge } from './StatusBadge'
import { PillarBadge } from './PillarBadge'
import { formatDate, getDayOfWeek, truncate, isAtRisk } from '@/lib/utils'
import type { PostWithRelations } from '@/lib/types'

type SortField = 'post_date' | 'topic' | 'status' | 'owner'
type SortDirection = 'asc' | 'desc'

interface PostTableProps {
  posts: PostWithRelations[]
  loading?: boolean
  selectedIds?: Set<string>
  onToggleSelect?: (id: string) => void
  onToggleSelectAll?: () => void
}

export function PostTable({ posts, loading, selectedIds, onToggleSelect, onToggleSelectAll }: PostTableProps) {
  const hasBulk = !!selectedIds && !!onToggleSelect && !!onToggleSelectAll
  const allSelected = hasBulk && posts.length > 0 && selectedIds!.size === posts.length
  const navigate = useNavigate()
  const [sortField, setSortField] = useState<SortField>('post_date')
  const [sortDirection, setSortDirection] = useState<SortDirection>('desc')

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

  if (loading) {
    return (
      <div className="rounded-xl border border-gray-100 shadow-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                {['', 'Date', 'Day', 'Topic', 'Hook', 'Pillar', 'Stage', 'Status', 'Owner', 'Actions'].map((h) => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-100">
              {[1, 2, 3, 4, 5].map((i) => (
                <tr key={i} className="animate-pulse">
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-24" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-20" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-40" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-48" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-28" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-16" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-20" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-24" /></td>
                  <td className="px-4 py-3"><div className="h-4 bg-gray-100 rounded-lg w-12" /></td>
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
      <div className="rounded-xl border border-gray-100 shadow-card overflow-hidden bg-white p-8 text-center">
        <Calendar className="h-12 w-12 text-gray-200 mx-auto mb-3" />
        <p className="text-gray-500 mb-2">No posts found</p>
        <Link to="/posts/new" className="text-sm text-primary-600 font-medium hover:text-primary-700">
          Create your first post
        </Link>
      </div>
    )
  }

  return (
    <div className="rounded-xl border border-gray-100 shadow-card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-gray-100">
          <thead className="bg-gray-50 sticky top-0 z-10">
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
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700"
                onClick={() => handleSort('post_date')}
              >
                Date <SortIcon field="post_date" />
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Day
              </th>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700"
                onClick={() => handleSort('topic')}
              >
                Topic <SortIcon field="topic" />
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Hook
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Pillar
              </th>
              <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Stage
              </th>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700"
                onClick={() => handleSort('status')}
              >
                Status <SortIcon field="status" />
              </th>
              <th
                className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:text-gray-700"
                onClick={() => handleSort('owner')}
              >
                Owner <SortIcon field="owner" />
              </th>
              <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Actions
              </th>
            </tr>
          </thead>
          <tbody className="bg-white divide-y divide-gray-100">
            {sortedPosts.map((post) => {
              const atRisk = isAtRisk(post.post_date, post.status)
              return (
                <tr
                  key={post.id}
                  onClick={() => navigate(`/posts/${post.id}`)}
                  className={`cursor-pointer transition-colors duration-200 ${
                    hasBulk && selectedIds!.has(post.id)
                      ? 'bg-primary-50/50 hover:bg-primary-50'
                      : atRisk
                      ? 'bg-amber-50/50 hover:bg-amber-50'
                      : 'hover:bg-gray-50'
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
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-900">
                    {formatDate(post.post_date)}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {getDayOfWeek(post.post_date)}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-900 max-w-xs">
                    <div className="flex items-center gap-2">
                      {atRisk && (
                        <span className="inline-block w-2 h-2 bg-amber-500 rounded-full" title="At Risk"></span>
                      )}
                      {truncate(post.topic, 40)}
                    </div>
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-500 max-w-xs">
                    {post.hook ? truncate(post.hook, 50) : '-'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    {post.content_pillar ? (
                      <PillarBadge name={post.content_pillar.name} />
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {post.growth_loop ? `Stage ${post.growth_loop.stage_number}` : '-'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap">
                    <StatusBadge status={post.status} size="sm" />
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-sm text-gray-500">
                    {post.owner?.name || '-'}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-right">
                    <div className="flex items-center justify-end gap-2">
                      {post.draft_link && (
                        <a
                          href={post.draft_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => e.stopPropagation()}
                          className="p-1 text-gray-400 hover:text-primary-600 rounded transition-colors duration-200"
                          title="View inspiration"
                        >
                          <ExternalLink className="h-4 w-4" />
                        </a>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation()
                          navigate(`/posts/${post.id}`)
                        }}
                        className="p-1 text-gray-400 hover:text-gray-600 rounded transition-colors duration-200"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </button>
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
