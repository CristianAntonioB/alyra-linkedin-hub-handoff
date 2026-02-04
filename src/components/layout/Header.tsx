import { useAuth } from '@/hooks/useAuth'
import { Bell } from 'lucide-react'

interface HeaderProps {
  title: string
  subtitle?: string
  actions?: React.ReactNode
}

export function Header({ title, subtitle, actions }: HeaderProps) {
  const { profile } = useAuth()

  return (
    <header className="bg-white border-b border-gray-100 shadow-sm px-6 py-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
          {subtitle && (
            <p className="mt-1 text-sm text-gray-500">{subtitle}</p>
          )}
        </div>

        <div className="flex items-center gap-4">
          {actions}

          <button className="relative p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100">
            <Bell className="h-5 w-5" />
            <span className="absolute top-1 right-1 h-2 w-2 bg-red-500 rounded-full"></span>
          </button>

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
