import { ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { LinkedInBanner } from './LinkedInBanner'
import { useTokenRefresh } from '@/hooks/useTokenRefresh'

interface AppLayoutProps {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  useTokenRefresh()

  return (
    <div className="flex h-screen bg-transparent">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        <LinkedInBanner />
        {children}
      </div>
    </div>
  )
}
