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
    <header className="relative z-30 bg-white border-b border-gray-100 shadow-sm px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
          {subtitle && (
            <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-4">
          <SearchBar />

          {actions}

          <NotificationPanel />

          <div className="flex items-center gap-2 pl-4 border-l border-gray-200">
            <span className="text-sm text-gray-500">
              Welcome back, <span className="font-medium text-gray-700">{profile?.name?.split(' ')[0]}</span>
            </span>
          </div>
        </div>
      </div>
    </header>
  )
}
