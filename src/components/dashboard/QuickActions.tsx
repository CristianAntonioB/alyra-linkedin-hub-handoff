// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Link } from 'react-router-dom'
import { Plus, Calendar, Repeat } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { cn, cardBase } from '@/lib/utils'

export function QuickActions() {
  const { canCreatePost } = useAuth()

  const actions = [
    ...(canCreatePost ? [{
      to: '/posts/new',
      icon: Plus,
      title: 'Create Post',
      description: 'Draft a new LinkedIn post',
      iconBg: 'bg-gradient-to-br from-primary-500 to-primary-700',
      iconColor: 'text-white',
    }] : []),
    {
      to: '/calendar',
      icon: Calendar,
      title: 'View Calendar',
      description: 'See upcoming content',
      iconBg: 'bg-gradient-to-br from-accent-500 to-accent-700',
      iconColor: 'text-white',
    },
    {
      to: '/growth-loop',
      icon: Repeat,
      title: 'Growth Loop',
      description: 'Review the 10-stage framework',
      iconBg: 'bg-gradient-to-br from-purple-500 to-purple-700',
      iconColor: 'text-white',
    },
  ]

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {actions.map((action, index) => (
        <Link
          key={action.title}
          to={action.to}
          className={cn(
            cardBase,
            'p-4 cursor-pointer group hover:scale-[1.03] transition-all duration-300',
            'animate-stagger-fade-in'
          )}
          style={{ animationDelay: `${index * 100}ms` }}
        >
          <div className={cn(
            'inline-flex items-center justify-center w-11 h-11 rounded-xl transition-all duration-300 shadow-sm',
            action.iconBg,
            'group-hover:scale-110 group-hover:shadow-lg group-hover:rotate-6'
          )}>
            <action.icon className={cn('h-5 w-5', action.iconColor)} />
          </div>
          <h4 className="font-semibold text-gray-900 mt-3">{action.title}</h4>
          <p className="text-xs text-gray-500 mt-0.5">{action.description}</p>
        </Link>
      ))}
    </div>
  )
}
