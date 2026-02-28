// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Link } from 'react-router-dom'
import { ShieldX } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'

interface PermissionGateProps {
  allowed: boolean
  children?: React.ReactNode
  fallbackMessage?: string
}

export function PermissionGate({
  allowed,
  children,
  fallbackMessage = 'You do not have permission to access this page.',
}: PermissionGateProps) {
  if (allowed) return <>{children}</>

  return (
    <PageContainer title="Access Denied">
      <div className="flex flex-col items-center justify-center py-16 text-center">
        <div className="flex items-center justify-center w-16 h-16 rounded-full bg-red-50 mb-4">
          <ShieldX className="h-8 w-8 text-red-400" />
        </div>
        <p className="text-gray-500 mb-6 max-w-md">{fallbackMessage}</p>
        <Link
          to="/"
          className="px-4 py-2 text-sm font-medium text-white bg-primary-600 rounded-lg hover:bg-primary-700 transition-colors"
        >
          Back to Dashboard
        </Link>
      </div>
    </PageContainer>
  )
}
