import { Link } from 'react-router-dom'
import { Calendar } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { PostCard } from '@/components/posts/PostCard'
import { useNext7DaysPosts } from '@/hooks/usePosts'
import { getWeekRangeString, getDayOfWeek, formatDateWithDay } from '@/lib/utils'
import { parseISO, format } from 'date-fns'

export function NextSevenDays() {
  const { posts, loading } = useNext7DaysPosts()

  // Group posts by date
  const postsByDate = posts.reduce((acc, post) => {
    const date = post.post_date
    if (!acc[date]) {
      acc[date] = []
    }
    acc[date].push(post)
    return acc
  }, {} as Record<string, typeof posts>)

  // Sort dates
  const sortedDates = Object.keys(postsByDate).sort()

  return (
    <PageContainer
      title="Next 7 Days"
      subtitle={getWeekRangeString()}
      actions={
        <Link
          to="/calendar"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
        >
          <Calendar className="h-4 w-4" />
          View All Posts
        </Link>
      }
    >
      {loading ? (
        <div className="flex items-center justify-center p-12">
          <div className="animate-spin h-8 w-8 border-4 border-primary-500 border-t-transparent rounded-full"></div>
        </div>
      ) : sortedDates.length === 0 ? (
        <div className="bg-white rounded-lg border border-gray-200 p-8 text-center">
          <Calendar className="h-12 w-12 text-gray-300 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">No posts scheduled</h3>
          <p className="text-gray-500 mb-4">
            You don't have any posts scheduled for the next 7 days.
          </p>
          <Link
            to="/posts/new"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700"
          >
            Create your first post
          </Link>
        </div>
      ) : (
        <div className="space-y-8">
          {sortedDates.map((date) => (
            <div key={date}>
              <h3 className="text-lg font-medium text-gray-900 mb-3 flex items-center gap-2">
                <span className="text-primary-600">{getDayOfWeek(date)}</span>
                <span className="text-gray-400">•</span>
                <span className="text-gray-600">{format(parseISO(date), 'MMMM d, yyyy')}</span>
              </h3>
              <div className="space-y-3">
                {postsByDate[date].map((post) => (
                  <PostCard key={post.id} post={post} showAtRiskWarning />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </PageContainer>
  )
}
