import { Link } from 'react-router-dom'
import { Plus, Calendar, Repeat } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { cardBase } from '@/lib/utils'

export function QuickActions() {
  const { canCreatePost } = useAuth()

  const actions = [
    ...(canCreatePost ? [{
      to: '/posts/new',
      icon: Plus,
      title: 'Create Post',
      description: 'Draft a new LinkedIn post',
      iconBg: 'bg-primary-100',
      iconColor: 'text-primary-600',
    }] : []),
    {
      to: '/calendar',
      icon: Calendar,
      title: 'View Calendar',
      description: 'See upcoming content',
      iconBg: 'bg-accent-100',
      iconColor: 'text-accent-600',
    },
    {
      to: '/growth-loop',
      icon: Repeat,
      title: 'Growth Loop',
      description: 'Review the 10-stage framework',
      iconBg: 'bg-purple-100',
      iconColor: 'text-purple-600',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {actions.map((action) => (
        <Link
          key={action.title}
          to={action.to}
          className={`${cardBase} p-4 cursor-pointer group`}
        >
          <div className={`inline-flex items-center justify-center w-10 h-10 rounded-xl ${action.iconBg}`}>
            <action.icon className={`h-5 w-5 ${action.iconColor}`} />
          </div>
          <h4 className="font-semibold text-gray-900 mt-3">{action.title}</h4>
          <p className="text-xs text-gray-500 mt-0.5">{action.description}</p>
        </Link>
      ))}
    </div>
  )
}
