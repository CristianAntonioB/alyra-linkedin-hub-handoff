// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatDateWithDay, truncate, cn, cardBase, getPerformanceTier, performanceTierConfig } from '@/lib/utils'
import { PillarBadge } from '@/components/posts/PillarBadge'
import { ExternalLink, Eye, Heart, MessageCircle, Share2, ArrowUpDown, ArrowUp, ArrowDown } from 'lucide-react'
import type { PostWithAnalytics, PostSortField, SortDirection } from '@/lib/types'

interface TopPostsTableProps {
  posts: PostWithAnalytics[]
  limit?: number
  title?: string
  className?: string
  isLoading?: boolean
}

const SORT_FIELDS: { field: PostSortField; label: string; icon?: typeof Eye }[] = [
  { field: 'impressions', label: 'Impressions', icon: Eye },
  { field: 'reactions_total', label: 'Reactions', icon: Heart },
  { field: 'comments_count', label: 'Comments', icon: MessageCircle },
  { field: 'reposts_count', label: 'Reposts', icon: Share2 },
  { field: 'engagement_rate', label: 'Eng. Rate' },
]

function getSortValue(post: PostWithAnalytics, field: PostSortField): number {
  if (!post.analytics) return 0
  switch (field) {
    case 'impressions': return post.analytics.impressions || 0
    case 'reactions_total': return post.analytics.reactions_total || 0
    case 'comments_count': return post.analytics.comments_count || 0
    case 'reposts_count': return post.analytics.reposts_count || 0
    case 'engagement_rate': return post.analytics.engagement_rate || 0
  }
}

export function TopPostsTable({
  posts,
  limit = 10,
  title = 'Top Performing Posts',
  className,
  isLoading,
}: TopPostsTableProps) {
  const [sortField, setSortField] = useState<PostSortField>('impressions')
  const [sortDir, setSortDir] = useState<SortDirection>('desc')

  const handleSort = (field: PostSortField) => {
    if (sortField === field) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'))
    } else {
      setSortField(field)
      setSortDir('desc')
    }
  }

  const topPosts = useMemo(() => {
    const multiplier = sortDir === 'desc' ? -1 : 1
    return [...posts]
      .filter((p) => p.analytics)
      .sort((a, b) => multiplier * (getSortValue(a, sortField) - getSortValue(b, sortField)))
      .slice(0, limit)
  }, [posts, limit, sortField, sortDir])

  if (isLoading) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <div className="h-5 w-48 animate-pulse rounded bg-gray-100" />
        <div className="mt-4 space-y-3">
          {[...Array(5)].map((_, i) => (
            <div key={i} className="h-16 animate-pulse rounded-lg bg-gray-50" />
          ))}
        </div>
      </div>
    )
  }

  if (topPosts.length === 0) {
    return (
      <div className={cn('p-6', cardBase, className)}>
        <h3 className="text-lg font-medium text-gray-900">{title}</h3>
        <div className="mt-4 flex h-40 items-center justify-center">
          <p className="text-sm text-gray-500">No posts with analytics data</p>
        </div>
      </div>
    )
  }

  return (
    <div className={cn('p-6', cardBase, className)}>
      <h3 className="mb-4 text-lg font-medium text-gray-900">{title}</h3>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-100">
              <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Post
              </th>
              <th className="pb-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                Pillar
              </th>
              {SORT_FIELDS.map(({ field, label, icon: FieldIcon }) => (
                <th key={field} className="pb-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  <button
                    type="button"
                    onClick={() => handleSort(field)}
                    className="inline-flex items-center justify-end gap-1 hover:text-gray-700 transition-colors"
                  >
                    {FieldIcon && <FieldIcon className="h-3.5 w-3.5" />}
                    {label}
                    {sortField === field ? (
                      sortDir === 'desc' ? <ArrowDown className="h-3 w-3" /> : <ArrowUp className="h-3 w-3" />
                    ) : (
                      <ArrowUpDown className="h-3 w-3 opacity-30" />
                    )}
                  </button>
                </th>
              ))}
              <th className="pb-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                Tier
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-50">
            {topPosts.map((post, index) => {
              const engRate = post.analytics?.engagement_rate || 0
              const tier = getPerformanceTier(engRate)
              const tierCfg = performanceTierConfig[tier]

              return (
                <tr key={post.id} className="group hover:bg-gray-50/50">
                  <td className="py-3 pr-4">
                    <div className="flex items-start gap-3">
                      <span className="flex h-6 w-6 items-center justify-center rounded-full bg-gray-100 text-xs font-medium text-gray-600">
                        {index + 1}
                      </span>
                      <div className="min-w-0">
                        <Link
                          to={`/posts/${post.id}`}
                          className="font-medium text-gray-900 hover:text-primary-600 line-clamp-1"
                        >
                          {truncate(post.topic, 50)}
                        </Link>
                        <p className="text-xs text-gray-500">
                          {formatDateWithDay(post.post_date)}
                        </p>
                      </div>
                      {post.linkedin_post_urn && (
                        <a
                          href={`https://www.linkedin.com/feed/update/${post.linkedin_post_urn}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          <ExternalLink className="h-4 w-4 text-gray-400 hover:text-primary-600" />
                        </a>
                      )}
                    </div>
                  </td>
                  <td className="py-3 pr-4">
                    {post.content_pillar && (
                      <PillarBadge name={post.content_pillar.name} />
                    )}
                  </td>
                  <td className="py-3 text-right font-medium text-gray-900">
                    {(post.analytics?.impressions || 0).toLocaleString()}
                  </td>
                  <td className="py-3 text-right text-gray-600">
                    {(post.analytics?.reactions_total || 0).toLocaleString()}
                  </td>
                  <td className="py-3 text-right text-gray-600">
                    {(post.analytics?.comments_count || 0).toLocaleString()}
                  </td>
                  <td className="py-3 text-right text-gray-600">
                    {(post.analytics?.reposts_count || 0).toLocaleString()}
                  </td>
                  <td className="py-3 text-right">
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium',
                        getEngagementRateColor(engRate)
                      )}
                    >
                      {(engRate * 100).toFixed(2)}%
                    </span>
                  </td>
                  <td className="py-3 text-right">
                    <span className={cn('inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium', tierCfg.bg, tierCfg.color)}>
                      {tierCfg.label}
                    </span>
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

function getEngagementRateColor(rate: number): string {
  if (rate >= 0.05) return 'bg-green-100 text-green-700'
  if (rate >= 0.03) return 'bg-blue-100 text-blue-700'
  if (rate >= 0.01) return 'bg-amber-100 text-amber-700'
  return 'bg-gray-100 text-gray-600'
}
