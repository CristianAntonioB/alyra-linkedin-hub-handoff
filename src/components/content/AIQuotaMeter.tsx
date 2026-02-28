// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * AI Quota Meter Component (Phase 22)
 *
 * Shows a visual usage meter for monthly AI generation quota.
 * Displays warning at 80%, blocks at 100%.
 */

import { Zap, AlertTriangle } from 'lucide-react'
import type { AIQuotaStatus } from '@/hooks/useAIUsage'

interface AIQuotaMeterProps {
  quota: AIQuotaStatus
}

export function AIQuotaMeter({ quota }: AIQuotaMeterProps) {
  const { usedPercent, used, limit, remaining, withinQuota } = quota

  const barColor = !withinQuota
    ? 'bg-red-500'
    : usedPercent >= 80
      ? 'bg-amber-500'
      : 'bg-primary-500'

  const bgColor = !withinQuota
    ? 'bg-red-50 border-red-200'
    : usedPercent >= 80
      ? 'bg-amber-50 border-amber-200'
      : 'bg-gray-50 border-gray-200'

  return (
    <div className={`rounded-lg border px-4 py-3 ${bgColor}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
          <Zap className="h-4 w-4" />
          AI Usage
        </div>
        <span className="text-xs text-gray-500">
          {used} / {limit} this month
        </span>
      </div>

      <div className="w-full bg-gray-200 rounded-full h-2">
        <div
          className={`h-2 rounded-full transition-all ${barColor}`}
          style={{ width: `${Math.min(usedPercent, 100)}%` }}
        />
      </div>

      {!withinQuota && (
        <div className="flex items-center gap-1.5 mt-2 text-xs text-red-600">
          <AlertTriangle className="h-3.5 w-3.5" />
          Monthly quota exceeded. AI generation is paused until next month.
        </div>
      )}
      {withinQuota && usedPercent >= 80 && (
        <div className="flex items-center gap-1.5 mt-2 text-xs text-amber-600">
          <AlertTriangle className="h-3.5 w-3.5" />
          {remaining} generation{remaining !== 1 ? 's' : ''} remaining this month.
        </div>
      )}
    </div>
  )
}
