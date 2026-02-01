import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Plus, Filter } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { PostTable } from '@/components/posts/PostTable'
import { usePosts, useReferenceData } from '@/hooks/usePosts'
import { useAuth } from '@/hooks/useAuth'
import type { PostStatus, PostFilters } from '@/lib/types'

const STATUS_OPTIONS: PostStatus[] = ['Planned', 'Drafting', 'Review', 'Approved', 'Scheduled', 'Posted']

export function ContentCalendar() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { canCreatePost } = useAuth()
  const { contentPillars, growthLoopStages } = useReferenceData()

  const [showFilters, setShowFilters] = useState(false)

  // Get filters from URL
  const filters: PostFilters = {
    status: (searchParams.get('status') as PostStatus) || null,
    contentPillarId: searchParams.get('pillar') ? Number(searchParams.get('pillar')) : null,
    growthLoopStage: searchParams.get('stage') ? Number(searchParams.get('stage')) : null,
  }

  const { posts, loading } = usePosts(filters)

  const updateFilter = (key: string, value: string | null) => {
    const newParams = new URLSearchParams(searchParams)
    if (value) {
      newParams.set(key, value)
    } else {
      newParams.delete(key)
    }
    setSearchParams(newParams)
  }

  const clearFilters = () => {
    setSearchParams({})
  }

  const hasActiveFilters = filters.status || filters.contentPillarId || filters.growthLoopStage

  return (
    <PageContainer
      title="Content Calendar"
      subtitle={`${posts.length} posts total`}
      actions={
        canCreatePost && (
          <Link
            to="/posts/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700"
          >
            <Plus className="h-4 w-4" />
            Create Post
          </Link>
        )
      }
    >
      <div className="space-y-4">
        {/* Filter Bar */}
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between">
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
            {hasActiveFilters && (
              <button
                onClick={clearFilters}
                className="text-sm text-gray-500 hover:text-gray-700"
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
                  onChange={(e) => updateFilter('status', e.target.value || null)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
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
                  onChange={(e) => updateFilter('pillar', e.target.value || null)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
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
                  onChange={(e) => updateFilter('stage', e.target.value || null)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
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
        </div>

        {/* Posts Table */}
        <PostTable posts={posts} loading={loading} />
      </div>
    </PageContainer>
  )
}
