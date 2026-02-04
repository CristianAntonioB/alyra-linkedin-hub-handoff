import { ReactNode } from 'react'
import { Sidebar } from './Sidebar'
import { useTokenRefresh } from '@/hooks/useTokenRefresh'

interface AppLayoutProps {
  children: ReactNode
}

export function AppLayout({ children }: AppLayoutProps) {
  useTokenRefresh()

  return (
    <div className="flex h-screen bg-[#fcfcfd]">
      <Sidebar />
      <div className="flex-1 flex flex-col overflow-hidden">
        {children}
      </div>
    </div>
  )
}
