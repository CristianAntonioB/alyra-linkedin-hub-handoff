import { useState, useEffect } from 'react'
import { BarChart3, RefreshCw, Loader2, DollarSign, Zap, Activity, Check, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCost, formatTokens } from '@/hooks/useAIUsage'
import type { AIUsageSummary, AIQuotaStatus } from '@/hooks/useAIUsage'

interface AIUsageTrackerProps {
  summary: AIUsageSummary | null
  quota: AIQuotaStatus | null
  loading: boolean
  lastUpdatedAt: Date | null
  onRefresh: () => void
  costBudgetCents: number | null
  onCostBudgetChange: (cents: number | null) => void
  canConfigure: boolean
}

const ACTION_LABELS: Record<string, { label: string; color: string }> = {
  content: { label: 'Content', color: 'bg-blue-500' },
  hooks: { label: 'Hooks', color: 'bg-purple-500' },
  ctas: { label: 'CTAs', color: 'bg-green-500' },
  chat: { label: 'AI Chat', color: 'bg-amber-500' },
  repurpose: { label: 'Repurpose', color: 'bg-pink-500' },
  extract_url: { label: 'URL Extract', color: 'bg-teal-500' },
  analyze_voice: { label: 'Voice', color: 'bg-orange-500' },
}

function getBarColor(percent: number): string {
  if (percent < 60) return 'bg-gradient-to-r from-emerald-400 to-emerald-500'
  if (percent < 80) return 'bg-gradient-to-r from-yellow-400 to-yellow-500'
  if (percent < 95) return 'bg-gradient-to-r from-orange-400 to-orange-500'
  return 'bg-gradient-to-r from-red-400 to-red-500'
}

function getRelativeTime(date: Date): string {
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 10) return 'just now'
  if (seconds < 60) return `${seconds}s ago`
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) return `${minutes} min ago`
  const hours = Math.floor(minutes / 60)
  return `${hours}h ago`
}

export function AIUsageTracker({
  summary,
  quota,
  loading,
  lastUpdatedAt,
  onRefresh,
  costBudgetCents,
  onCostBudgetChange,
  canConfigure,
}: AIUsageTrackerProps) {
  const [relativeTime, setRelativeTime] = useState('')
  const [editingBudget, setEditingBudget] = useState(false)
  const [budgetInput, setBudgetInput] = useState('')

  // Update relative time display every 30s
  useEffect(() => {
    if (!lastUpdatedAt) return
    setRelativeTime(getRelativeTime(lastUpdatedAt))
    const interval = setInterval(() => {
      setRelativeTime(getRelativeTime(lastUpdatedAt))
    }, 30_000)
    return () => clearInterval(interval)
  }, [lastUpdatedAt])

  const handleBudgetEdit = () => {
    setBudgetInput(costBudgetCents ? (costBudgetCents / 100).toFixed(2) : '')
    setEditingBudget(true)
  }

  const handleBudgetSave = () => {
    const parsed = parseFloat(budgetInput)
    if (budgetInput.trim() === '' || isNaN(parsed) || parsed <= 0) {
      onCostBudgetChange(null)
    } else {
      onCostBudgetChange(Math.round(parsed * 100))
    }
    setEditingBudget(false)
  }

  const handleBudgetCancel = () => {
    setEditingBudget(false)
  }

  const costPercent = costBudgetCents && costBudgetCents > 0 && summary
    ? Math.min(100, Math.round((summary.totalCostCents / costBudgetCents) * 100))
    : null

  // Sort actions by count descending
  const sortedActions = summary
    ? Object.entries(summary.byAction).sort(([, a], [, b]) => b.count - a.count)
    : []

  const maxActionCount = sortedActions.length > 0 ? sortedActions[0][1].count : 1

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-teal-400 to-teal-600" />
        <div className="p-2 bg-teal-50 rounded-lg">
          <BarChart3 className="h-5 w-5 text-teal-600" />
        </div>
        <div className="flex-1">
          <h3 className="text-base font-semibold text-gray-900">API Usage & Cost</h3>
          <p className="text-sm text-gray-500">Track AI generation usage and spend this month</p>
        </div>
        {loading && <Loader2 className="h-4 w-4 animate-spin text-gray-400" />}
      </div>

      {/* Quota Usage Bar */}
      {quota && (
        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Quota Usage</span>
            </div>
            <span className="text-sm text-gray-600">
              <span className="font-semibold">{quota.used}</span>
              <span className="text-gray-400"> / {quota.limit} calls</span>
              <span className="ml-1.5 text-xs text-gray-400">({quota.usedPercent}%)</span>
            </span>
          </div>
          <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={cn('h-full rounded-full transition-all duration-500', getBarColor(quota.usedPercent))}
              style={{ width: `${Math.min(100, quota.usedPercent)}%` }}
            />
          </div>
          {!quota.withinQuota && (
            <p className="text-xs text-red-600 mt-1.5 font-medium">Quota exceeded — AI generation is paused until next month.</p>
          )}
        </div>
      )}

      {/* Cost Display + Budget Bar */}
      {summary && (
        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Cost This Month</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-gray-900">{formatCost(summary.totalCostCents)}</span>
              {costBudgetCents && !editingBudget && (
                <span className="text-sm text-gray-400">/ {formatCost(costBudgetCents)} budget</span>
              )}
              {!editingBudget && canConfigure && (
                <button
                  onClick={handleBudgetEdit}
                  className="text-xs text-teal-600 hover:text-teal-700 font-medium"
                >
                  {costBudgetCents ? 'Edit' : 'Set Budget'}
                </button>
              )}
            </div>
          </div>

          {/* Inline budget editor */}
          {editingBudget && (
            <div className="flex items-center gap-2 mb-2">
              <span className="text-xs text-gray-500">$</span>
              <input
                type="number"
                min="0"
                step="0.50"
                value={budgetInput}
                onChange={e => setBudgetInput(e.target.value)}
                onKeyDown={e => {
                  if (e.key === 'Enter') handleBudgetSave()
                  if (e.key === 'Escape') handleBudgetCancel()
                }}
                placeholder="e.g. 10.00"
                autoFocus
                className="w-28 px-2 py-1 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
              />
              <button onClick={handleBudgetSave} className="p-1 text-green-600 hover:text-green-700">
                <Check className="h-4 w-4" />
              </button>
              <button onClick={handleBudgetCancel} className="p-1 text-gray-400 hover:text-gray-600">
                <X className="h-4 w-4" />
              </button>
              {costBudgetCents && (
                <button
                  onClick={() => { onCostBudgetChange(null); setEditingBudget(false) }}
                  className="text-xs text-red-500 hover:text-red-600"
                >
                  Remove
                </button>
              )}
            </div>
          )}

          {/* Cost progress bar (only if budget set) */}
          {costPercent !== null && (
            <>
              <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className={cn('h-full rounded-full transition-all duration-500', getBarColor(costPercent))}
                  style={{ width: `${costPercent}%` }}
                />
              </div>
              <p className="text-xs text-gray-400 mt-1">{costPercent}% of monthly budget used</p>
            </>
          )}
        </div>
      )}

      {/* Token Breakdown */}
      {summary && (
        <div className="grid grid-cols-2 gap-3">
          <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
            <div className="flex items-center gap-1.5 mb-1">
              <Zap className="h-3.5 w-3.5 text-blue-500" />
              <span className="text-xs font-medium text-gray-500">Input Tokens</span>
            </div>
            <span className="text-lg font-semibold text-gray-900">{formatTokens(summary.totalInputTokens)}</span>
          </div>
          <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
            <div className="flex items-center gap-1.5 mb-1">
              <Zap className="h-3.5 w-3.5 text-purple-500" />
              <span className="text-xs font-medium text-gray-500">Output Tokens</span>
            </div>
            <span className="text-lg font-semibold text-gray-900">{formatTokens(summary.totalOutputTokens)}</span>
          </div>
        </div>
      )}

      {/* Usage by Action */}
      {sortedActions.length > 0 && (
        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
          <p className="text-sm font-medium text-gray-700 mb-3">Usage by Action</p>
          <div className="space-y-2.5">
            {sortedActions.map(([action, data]) => {
              const meta = ACTION_LABELS[action] || { label: action, color: 'bg-gray-500' }
              const barWidth = Math.max(4, Math.round((data.count / maxActionCount) * 100))
              return (
                <div key={action}>
                  <div className="flex items-center justify-between text-xs mb-1">
                    <span className="font-medium text-gray-600">{meta.label}</span>
                    <span className="text-gray-400">
                      {data.count} call{data.count !== 1 ? 's' : ''} &middot; {formatCost(data.costCents)}
                    </span>
                  </div>
                  <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                    <div
                      className={cn('h-full rounded-full transition-all duration-300', meta.color)}
                      style={{ width: `${barWidth}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Footer: last updated + refresh */}
      <div className="flex items-center justify-between text-xs text-gray-400 pt-1">
        <span>
          {lastUpdatedAt ? `Updated ${relativeTime}` : 'Loading...'}
          <span className="ml-2 hidden sm:inline">Auto-refreshes every 5 min</span>
        </span>
        <button
          onClick={onRefresh}
          disabled={loading}
          className="inline-flex items-center gap-1 text-teal-600 hover:text-teal-700 font-medium disabled:opacity-50"
        >
          <RefreshCw className={cn('h-3.5 w-3.5', loading && 'animate-spin')} />
          Refresh
        </button>
      </div>
    </div>
  )
}
