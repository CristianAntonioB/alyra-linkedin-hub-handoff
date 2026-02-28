// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Link } from 'react-router-dom'
import { AlertTriangle } from 'lucide-react'

interface AtRiskAlertProps {
  count: number
}

export function AtRiskAlert({ count }: AtRiskAlertProps) {
  if (count === 0) return null

  return (
    <div className="bg-amber-50/90 backdrop-blur-sm border border-amber-200 rounded-xl shadow-sm p-4 animate-scale-in">
      <div className="flex items-start gap-3">
        <div className="rounded-full bg-gradient-to-br from-amber-400 to-amber-600 p-2 shadow-sm">
          <AlertTriangle className="h-5 w-5 text-white" />
        </div>
        <div className="flex-1">
          <h3 className="text-sm font-medium text-amber-800">
            {count} Post{count > 1 ? 's' : ''} at Risk
          </h3>
          <p className="text-sm text-amber-700 mt-1">
            {count === 1 ? 'This post is' : 'These posts are'} scheduled for the next 7 days but not yet approved.
          </p>
          <Link
            to="/next-7-days"
            className="inline-block mt-2 text-sm font-medium text-amber-700 hover:text-amber-800 underline"
          >
            Review now →
          </Link>
        </div>
      </div>
    </div>
  )
}
