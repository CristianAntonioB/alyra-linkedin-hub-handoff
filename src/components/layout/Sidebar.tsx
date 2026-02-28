// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect } from 'react'
import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  Home,
  Calendar,
  Clock,
  RefreshCw,
  BarChart3,
  Users,
  Archive,
  Puzzle,
  BookOpen,
  FileText,
  Settings,
  Plus,
  LogOut,
  ArrowLeftToLine,
  ArrowRightFromLine,
  User as UserIcon,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useBranding } from '@/hooks/useBranding'
import type { LucideIcon } from 'lucide-react'

interface NavItem {
  name: string
  href: string
  icon: LucideIcon
  color: string
}

const planAndCreate: NavItem[] = [
  { name: 'Dashboard', href: '/', icon: Home, color: 'from-primary-500 to-primary-700' },
  { name: 'Content Calendar', href: '/calendar', icon: Calendar, color: 'from-violet-500 to-purple-700' },
  { name: 'Next 7 Days', href: '/next-7-days', icon: Clock, color: 'from-amber-400 to-orange-600' },
  { name: 'Content Tools', href: '/content-tools', icon: Puzzle, color: 'from-fuchsia-400 to-purple-600' },
  { name: 'Knowledge Base', href: '/knowledge-base', icon: BookOpen, color: 'from-teal-400 to-teal-700' },
]

const growAndMeasure: NavItem[] = [
  { name: 'Growth Loop', href: '/growth-loop', icon: RefreshCw, color: 'from-emerald-400 to-green-600' },
  { name: 'Analytics', href: '/analytics', icon: BarChart3, color: 'from-cyan-400 to-blue-600' },
  { name: 'Leads', href: '/leads', icon: Users, color: 'from-rose-400 to-pink-600' },
  { name: 'Repurpose', href: '/repurpose', icon: Archive, color: 'from-indigo-400 to-indigo-700' },
]

function NavItemLink({ item, isCollapsed }: { item: NavItem; isCollapsed: boolean }) {
  return (
    <NavLink
      to={item.href}
      end={item.href === '/'}
      className={({ isActive }) =>
        cn(
          'relative group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
          isActive
            ? 'bg-gradient-brand-subtle text-primary-700 shadow-sm border border-primary-200/60'
            : 'text-gray-500 hover:bg-gray-100/80 hover:text-gray-900'
        )
      }
    >
      {({ isActive }) => (
        <>
          {isActive && (
            <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-brand rounded-r-sm" />
          )}
          <div
            className={cn(
              'flex items-center justify-center w-8 h-8 flex-shrink-0 rounded-lg bg-gradient-to-br shadow-sm transition-all duration-200',
              item.color,
              isActive
                ? 'opacity-100 scale-110 shadow-md'
                : 'opacity-80 group-hover:opacity-100 group-hover:scale-110 group-hover:shadow-md'
            )}
            title={isCollapsed ? item.name : undefined}
          >
            <item.icon className="h-4 w-4 text-white" />
          </div>
          {!isCollapsed && <span className="truncate">{item.name}</span>}
        </>
      )}
    </NavLink>
  )
}

export function Sidebar() {
  const { profile, signOut, canCreatePost, canAccessSettings } = useAuth()
  const { appName, tagline, logoUrl } = useBranding()
  const [isCollapsed, setIsCollapsed] = useState(false)

  useEffect(() => {
    const saved = localStorage.getItem('alyra-sidebar-collapsed')
    if (saved === 'true') setIsCollapsed(true)
  }, [])

  const toggleCollapse = () => {
    setIsCollapsed(prev => {
      const next = !prev
      localStorage.setItem('alyra-sidebar-collapsed', String(next))
      return next
    })
  }

  return (
    <div className={cn(
      "flex h-screen flex-col bg-white/70 backdrop-blur-xl border-r border-gray-200/50 text-gray-700 transition-all duration-300",
      isCollapsed ? "w-20" : "w-64"
    )}>
      {/* Logo */}
      <div className={cn("flex h-16 items-center border-b border-gray-200/40", isCollapsed ? "justify-center px-0" : "px-6")}>
        {isCollapsed ? (
          <span className="text-xl font-bold bg-gradient-brand bg-clip-text text-transparent">
            {appName.charAt(0)}
          </span>
        ) : (
          <>
            {logoUrl ? (
              <img src={logoUrl} alt={appName} className="h-8 max-w-[120px] object-contain" />
            ) : (
              <span className="text-xl font-bold bg-gradient-brand bg-clip-text text-transparent">{appName}</span>
            )}
            <span className="ml-2 text-xs font-medium text-gray-400 tracking-wide uppercase truncate">{tagline}</span>
          </>
        )}
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-3 py-4 overflow-y-auto overflow-x-hidden">
        {/* Plan & Create */}
        {!isCollapsed && (
          <p className="px-3 mb-2 text-[10px] font-semibold uppercase tracking-widest text-gray-400 truncate">
            Plan & Create
          </p>
        )}
        <div className="space-y-1">
          {planAndCreate.map((item) => (
            <NavItemLink key={item.name} item={item} isCollapsed={isCollapsed} />
          ))}
        </div>

        {/* Grow & Measure */}
        <div className={cn("mt-5 mb-2", isCollapsed ? "border-t border-gray-200/60 mx-2 pt-5" : "")}>
          {!isCollapsed && (
            <p className="px-3 text-[10px] font-semibold uppercase tracking-widest text-gray-400 truncate">
              Grow & Measure
            </p>
          )}
        </div>
        <div className="space-y-1">
          {growAndMeasure.map((item) => (
            <NavItemLink key={item.name} item={item} isCollapsed={isCollapsed} />
          ))}
        </div>

        {/* My Profile link for non-admin users */}
        {!canAccessSettings && (
          <>
            <div className="mx-3 mt-5 mb-3 border-t border-gray-200/60" />
            <div className="space-y-1">
              <NavLink
                to="/settings"
                className={({ isActive }) =>
                  cn(
                    'relative group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                    isActive
                      ? 'bg-gradient-brand-subtle text-primary-700 shadow-sm border border-primary-200/60'
                      : 'text-gray-500 hover:bg-gray-100/80 hover:text-gray-900'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    {isActive && (
                      <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-brand rounded-r-sm" />
                    )}
                    <div
                      className={cn(
                        'flex items-center justify-center w-8 h-8 flex-shrink-0 rounded-lg bg-gradient-to-br from-primary-500 to-primary-700 shadow-sm transition-all duration-200',
                        isActive
                          ? 'opacity-100 scale-110 shadow-md'
                          : 'opacity-80 group-hover:opacity-100 group-hover:scale-110 group-hover:shadow-md'
                      )}
                      title={isCollapsed ? "My Profile" : undefined}
                    >
                      <UserIcon className="h-4 w-4 text-white" />
                    </div>
                    {!isCollapsed && <span className="truncate">My Profile</span>}
                  </>
                )}
              </NavLink>
            </div>
          </>
        )}

        {/* Admin section */}
        {canAccessSettings && (
          <>
            <div className="mx-3 mt-5 mb-3 border-t border-gray-200/60" />
            <div className="space-y-1">
              {canAccessSettings && (
                <NavLink
                  to="/audit"
                  className={({ isActive }) =>
                    cn(
                      'relative group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                      isActive
                        ? 'bg-gradient-brand-subtle text-primary-700 shadow-sm border border-primary-200/60'
                        : 'text-gray-500 hover:bg-gray-100/80 hover:text-gray-900'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-brand rounded-r-sm" />
                      )}
                      <div
                        className={cn(
                          'flex items-center justify-center w-8 h-8 flex-shrink-0 rounded-lg bg-gradient-to-br from-gray-500 to-gray-700 shadow-sm transition-all duration-200',
                          isActive
                            ? 'opacity-100 scale-110 shadow-md'
                            : 'opacity-80 group-hover:opacity-100 group-hover:scale-110 group-hover:shadow-md'
                        )}
                        title={isCollapsed ? "Audit Log" : undefined}
                      >
                        <FileText className="h-4 w-4 text-white" />
                      </div>
                      {!isCollapsed && <span className="truncate">Audit Log</span>}
                    </>
                  )}
                </NavLink>
              )}

              {canAccessSettings && (
                <NavLink
                  to="/settings"
                  className={({ isActive }) =>
                    cn(
                      'relative group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200',
                      isActive
                        ? 'bg-gradient-brand-subtle text-primary-700 shadow-sm border border-primary-200/60'
                        : 'text-gray-500 hover:bg-gray-100/80 hover:text-gray-900'
                    )
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-gradient-brand rounded-r-sm" />
                      )}
                      <div
                        className={cn(
                          'flex items-center justify-center w-8 h-8 flex-shrink-0 rounded-lg bg-gradient-to-br from-slate-400 to-slate-600 shadow-sm transition-all duration-200',
                          isActive
                            ? 'opacity-100 scale-110 shadow-md'
                            : 'opacity-80 group-hover:opacity-100 group-hover:scale-110 group-hover:shadow-md'
                        )}
                        title={isCollapsed ? "Settings" : undefined}
                      >
                        <Settings className="h-4 w-4 text-white" />
                      </div>
                      {!isCollapsed && <span className="truncate">Settings</span>}
                    </>
                  )}
                </NavLink>
              )}
            </div>
          </>
        )}

        {/* Collapse sidebar */}
        <div className={cn("mt-3", isCollapsed ? "mx-2 flex justify-center" : "")}>
          <button
            onClick={toggleCollapse}
            className={cn(
              "group flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium text-gray-400 hover:bg-gray-100/80 hover:text-gray-900 transition-all duration-200",
              isCollapsed && "px-0 justify-center w-full"
            )}
            title={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          >
            <div className="flex items-center justify-center w-8 h-8 flex-shrink-0 rounded-lg bg-gradient-to-br from-gray-300 to-gray-500 opacity-80 shadow-sm transition-all duration-200 group-hover:opacity-100 group-hover:scale-110 group-hover:shadow-md">
              {isCollapsed
                ? <ArrowRightFromLine className="h-4 w-4 text-white" />
                : <ArrowLeftToLine className="h-4 w-4 text-white" />}
            </div>
            {!isCollapsed && <span className="truncate">Collapse</span>}
          </button>
        </div>
      </nav>

      {/* Create Post */}
      {canCreatePost && (
        <div className="p-3 mt-auto">
          <NavLink
            to="/posts/new"
            className={cn(
              "group flex items-center justify-center gap-2 rounded-xl text-sm font-semibold bg-gradient-brand text-white shadow-glow-brand transition-all duration-200 hover:shadow-lg hover:scale-[1.03] active:scale-[0.98]",
              isCollapsed ? "w-10 h-10 mx-auto p-0" : "w-full py-2.5 px-4"
            )}
            title={isCollapsed ? "Create Post" : undefined}
          >
            <Plus className="h-5 w-5 transition-transform duration-200 group-hover:rotate-90 flex-shrink-0" />
            {!isCollapsed && <span className="truncate">Create Post</span>}
          </NavLink>
        </div>
      )}

      {/* User section */}
      <div className="border-t border-gray-200/40 p-3">
        <div className={cn("flex items-center", isCollapsed ? "justify-center" : "gap-3 px-1")}>
          {profile?.avatar_url ? (
            <img
              src={profile.avatar_url}
              alt={profile.name || 'User'}
              className="h-10 w-10 flex-shrink-0 rounded-full object-cover ring-2 ring-white shadow-sm"
              title={isCollapsed ? `${profile.name} • Sign out` : undefined}
              onClick={isCollapsed ? signOut : undefined}
            />
          ) : (
            <button
              className="h-10 w-10 flex-shrink-0 rounded-full bg-gradient-brand flex items-center justify-center ring-2 ring-white shadow-sm cursor-pointer"
              title={isCollapsed ? `${profile?.name || 'User'} • Sign out` : undefined}
              onClick={isCollapsed ? signOut : undefined}
            >
              <span className="text-sm font-medium text-white">
                {profile?.name?.charAt(0).toUpperCase() || 'U'}
              </span>
            </button>
          )}
          {!isCollapsed && (
            <>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {profile?.nickname || profile?.first_name || profile?.name || 'User'}
                </p>
                <p className="text-xs text-gray-400 capitalize truncate">
                  {profile?.role?.name ?? 'Member'}
                </p>
              </div>
              <button
                onClick={signOut}
                className="p-2 flex-shrink-0 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors duration-200"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
