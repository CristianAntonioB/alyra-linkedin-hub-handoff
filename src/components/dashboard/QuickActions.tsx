import { Link } from 'react-router-dom'
import { Plus, Calendar, Repeat } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

export function QuickActions() {
  const { canCreatePost } = useAuth()

  return (
    <div className="flex flex-wrap gap-3">
      {canCreatePost && (
        <Link
          to="/posts/new"
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700"
        >
          <Plus className="h-4 w-4" />
          Create Post
        </Link>
      )}
      <Link
        to="/calendar"
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
      >
        <Calendar className="h-4 w-4" />
        View Calendar
      </Link>
      <Link
        to="/growth-loop"
        className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
      >
        <Repeat className="h-4 w-4" />
        Growth Loop Guide
      </Link>
    </div>
  )
}
