// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Search } from 'lucide-react'
import { cn, cardBase } from '@/lib/utils'
import type { TavilyUsageStatus } from '@/hooks/useTavilyUsage'

interface WebResearchSettingsProps {
  webResearchEnabled: boolean
  onWebResearchToggle: (enabled: boolean) => void
  canConfigureAI: boolean
  tavilyUsage: TavilyUsageStatus | null
}

export function WebResearchSettings({
  webResearchEnabled, onWebResearchToggle, canConfigureAI, tavilyUsage,
}: WebResearchSettingsProps) {
  return (
    <div className={cn(cardBase, 'p-6')}>
      <div className="flex items-center gap-3 mb-4">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-blue-400 to-blue-600" />
        <div className="p-2 bg-blue-50 rounded-lg">
          <Search className="h-5 w-5 text-blue-600" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-gray-900">LinkedIn Content Research</h2>
          <p className="text-sm text-gray-500">
            Search the web for proven LinkedIn content patterns before each AI generation
          </p>
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={webResearchEnabled}
          onClick={() => onWebResearchToggle(!webResearchEnabled)}
          disabled={!canConfigureAI}
          className={cn(
            'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
            webResearchEnabled ? 'bg-blue-500' : 'bg-gray-300',
            !canConfigureAI && 'opacity-50 cursor-not-allowed'
          )}
        >
          <span className={cn(
            'inline-block h-4 w-4 rounded-full bg-white transition-transform',
            webResearchEnabled ? 'translate-x-6' : 'translate-x-1'
          )} />
        </button>
      </div>
      <p className="text-xs text-gray-400 ml-[52px]">
        Adds ~2-4s per unique topic but significantly improves engagement optimization.
        Requires a Tavily API key configured in the server environment. Free tier includes 1,000 searches/month.
      </p>

      {/* Tavily usage bar */}
      {webResearchEnabled && tavilyUsage && (
        <div className="mt-3 ml-[52px]">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-xs font-medium text-gray-600">Web Searches This Month</span>
            <span className="text-xs text-gray-500">
              <span className="font-semibold">{tavilyUsage.used.toLocaleString()}</span>
              <span className="text-gray-400"> / {tavilyUsage.limit.toLocaleString()}</span>
              <span className="ml-1 text-gray-400">({tavilyUsage.usedPercent}%)</span>
            </span>
          </div>
          <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={cn(
                'h-full rounded-full transition-all duration-500',
                tavilyUsage.usedPercent < 60
                  ? 'bg-gradient-to-r from-emerald-400 to-emerald-500'
                  : tavilyUsage.usedPercent < 80
                    ? 'bg-gradient-to-r from-yellow-400 to-yellow-500'
                    : tavilyUsage.usedPercent < 95
                      ? 'bg-gradient-to-r from-orange-400 to-orange-500'
                      : 'bg-gradient-to-r from-red-400 to-red-500',
              )}
              style={{ width: `${Math.min(100, tavilyUsage.usedPercent)}%` }}
            />
          </div>
          {tavilyUsage.usedPercent >= 95 && (
            <p className="text-xs text-red-600 mt-1 font-medium">
              Approaching Tavily free tier limit. Web research may stop working this month.
            </p>
          )}
        </div>
      )}
    </div>
  )
}
