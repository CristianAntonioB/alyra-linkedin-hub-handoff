import { NavLink } from 'react-router-dom'
import { cn } from '@/lib/utils'
import {
  LayoutDashboard,
  Calendar,
  Clock,
  Repeat,
  BarChart3,
  Users,
  Recycle,
  Sparkles,
  BookOpen,
  Shield,
  Settings,
  Plus,
  LogOut,
} from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'

const navigation = [
  { name: 'Dashboard', href: '/', icon: LayoutDashboard },
  { name: 'Content Calendar', href: '/calendar', icon: Calendar },
  { name: 'Next 7 Days', href: '/next-7-days', icon: Clock },
  { name: 'Growth Loop', href: '/growth-loop', icon: Repeat },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'Leads', href: '/leads', icon: Users },
  { name: 'Repurpose', href: '/repurpose', icon: Recycle },
  { name: 'Content Tools', href: '/content-tools', icon: Sparkles },
  { name: 'Knowledge Base', href: '/knowledge-base', icon: BookOpen },
]

export function Sidebar() {
  const { profile, signOut, canCreatePost, isAdmin, canAccessSettings } = useAuth()

  return (
    <div className="flex h-screen w-64 flex-col bg-white border-r border-gray-100 shadow-sm">
      {/* Logo */}
      <div className="flex h-16 items-center px-6 border-b border-gray-100">
        <span className="text-xl font-bold bg-gradient-brand bg-clip-text text-transparent">Alyra</span>
        <span className="ml-2 text-sm text-gray-500">LinkedIn Hub</span>
      </div>

      {/* Navigation */}
      <nav className="flex-1 px-4 py-4 space-y-1">
        {navigation.map((item) => (
          <NavLink
            key={item.name}
            to={item.href}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200',
                isActive
                  ? 'bg-primary-50 text-primary-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )
            }
          >
            <item.icon className="h-5 w-5" />
            {item.name}
          </NavLink>
        ))}

        {isAdmin && (
          <NavLink
            to="/audit"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200 mt-2',
                isActive
                  ? 'bg-primary-50 text-primary-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )
            }
          >
            <Shield className="h-5 w-5" />
            Audit Log
          </NavLink>
        )}

        {canAccessSettings && (
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors duration-200',
                isActive
                  ? 'bg-primary-50 text-primary-700 shadow-sm'
                  : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
              )
            }
          >
            <Settings className="h-5 w-5" />
            Settings
          </NavLink>
        )}

        {canCreatePost && (
          <NavLink
            to="/posts/new"
            className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium bg-primary-600 text-white hover:bg-primary-700 transition-colors duration-200 mt-4"
          >
            <Plus className="h-5 w-5" />
            Create Post
          </NavLink>
        )}
      </nav>

      {/* User section */}
      <div className="border-t border-gray-100 p-4">
        <div className="flex items-center gap-3">
          <div className="h-10 w-10 rounded-full bg-primary-100 flex items-center justify-center">
            <span className="text-sm font-medium text-primary-700">
              {profile?.name?.charAt(0).toUpperCase() || 'U'}
            </span>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-gray-900 truncate">
              {profile?.name || 'User'}
            </p>
            <p className="text-xs text-gray-500 capitalize">
              {profile?.role?.replace('_', ' ') || 'Content Lead'}
            </p>
          </div>
          <button
            onClick={signOut}
            className="p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-colors duration-200"
            title="Sign out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </div>
    </div>
  )
}
