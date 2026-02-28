// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useAuth } from '@/hooks/useAuth'
import { usePerformanceAlerts } from '@/hooks/usePerformanceAlerts'
import { NotificationPanel } from './NotificationPanel'
import { SearchBar } from './SearchBar'

interface HeaderProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  const { profile } = useAuth()
  usePerformanceAlerts()

  return (
    <header className="relative z-30 bg-white/60 backdrop-blur-xl border-b border-gray-200/30 px-6 py-2.5">
      <div className="flex items-center justify-between">
        <div className="min-w-0">
          <h1 className="text-lg font-semibold tracking-tight text-gray-900">{title}</h1>
          {subtitle && (
            <p className="text-xs text-gray-400 truncate">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-3">
          <SearchBar />

          {actions && (
            <>
              <div className="h-4 w-px bg-gray-200/60" />
              {actions}
            </>
          )}

          <div className="h-4 w-px bg-gray-200/60" />

          <div className="flex items-center gap-1.5">
            <NotificationPanel />

            {profile?.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.nickname || profile.first_name || profile.name || 'User'}
                title={profile.nickname || profile.first_name || profile.name || 'User'}
                className="h-8 w-8 rounded-full object-cover ring-2 ring-white/80"
              />
            ) : (
              <div
                title={profile?.nickname || profile?.first_name || profile?.name || 'User'}
                className="h-8 w-8 rounded-full bg-gradient-brand flex items-center justify-center ring-2 ring-white/80"
              >
                <span className="text-xs font-semibold text-white">
                  {profile?.name?.charAt(0).toUpperCase() || 'U'}
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  )
}
