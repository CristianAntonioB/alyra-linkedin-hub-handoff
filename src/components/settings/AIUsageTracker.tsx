// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect } from 'react'
import { BarChart3, RefreshCw, Loader2, DollarSign, Zap, Activity, Check, X, Users, Pencil, RotateCcw, ChevronDown, ChevronUp, List } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatCost, formatTokens } from '@/hooks/useAIUsage'
import type { AIUsageSummary, AIQuotaStatus } from '@/hooks/useAIUsage'
import type { AIUsageMetric } from '@/lib/types'

interface UsageProfile {
  id: string
  name: string
  email: string
}

interface AIUsageTrackerProps {
  summary: AIUsageSummary | null
  usage: AIUsageMetric[]
  quota: AIQuotaStatus | null
  loading: boolean
  lastUpdatedAt: Date | null
  onRefresh: () => void
  costBudgetCents: number | null
  onCostBudgetChange: (cents: number | null) => void
  canConfigure: boolean
  // Org-wide view (admin-only)
  isOrgWideCapable: boolean
  profileFilter: string | null | undefined
  onProfileFilterChange: (filter: string | null | undefined) => void
  profiles: UsageProfile[] | null
  // Per-user quota management (admin-only)
  onUserQuotaChange?: (profileId: string, quota: number | null, budgetCents: number | null) => void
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

function shortModelName(model: string): string {
  if (model.includes('opus')) return 'Opus'
  if (model.includes('sonnet')) return 'Sonnet'
  if (model.includes('haiku')) return 'Haiku'
  if (model.includes('4.1-nano')) return '4.1 Nano'
  if (model.includes('4.1-mini')) return '4.1 Mini'
  if (model.includes('4.1')) return 'GPT-4.1'
  if (model.includes('4o-mini')) return '4o Mini'
  if (model.includes('4o')) return 'GPT-4o'
  if (model.includes('4-turbo')) return '4 Turbo'
  if (model.includes('3.5')) return '3.5 Turbo'
  return model
}

export function AIUsageTracker({
  summary,
  usage,
  quota,
  loading,
  lastUpdatedAt,
  onRefresh,
  costBudgetCents,
  onCostBudgetChange,
  canConfigure,
  isOrgWideCapable,
  profileFilter,
  onProfileFilterChange,
  profiles,
  onUserQuotaChange,
}: AIUsageTrackerProps) {
  const [relativeTime, setRelativeTime] = useState('')
  const [editingBudget, setEditingBudget] = useState(false)
  const [budgetInput, setBudgetInput] = useState('')
  const [editingUserLimits, setEditingUserLimits] = useState(false)
  const [userQuotaInput, setUserQuotaInput] = useState('')
  const [userBudgetInput, setUserBudgetInput] = useState('')
  const [activityExpanded, setActivityExpanded] = useState(false)

  // Whether we're viewing a specific other user (not self, not all)
  const isViewingSpecificUser = typeof profileFilter === 'string'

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

      {/* User filter dropdown (admin-only) */}
      {isOrgWideCapable && profiles && profiles.length > 0 && (
        <div className="p-3 bg-gray-50 rounded-xl border border-gray-100">
          <div className="flex items-center gap-2">
            <Users className="h-4 w-4 text-gray-500 shrink-0" />
            <span className="text-sm font-medium text-gray-700 shrink-0">Viewing:</span>
            <select
              value={profileFilter === null ? '__all__' : profileFilter === undefined ? '__self__' : profileFilter}
              onChange={(e) => {
                const val = e.target.value
                if (val === '__all__') onProfileFilterChange(null)
                else if (val === '__self__') onProfileFilterChange(undefined)
                else onProfileFilterChange(val)
              }}
              className="flex-1 text-sm px-3 py-1.5 border border-gray-200 rounded-lg bg-white
                         focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 cursor-pointer"
            >
              <option value="__all__">All Users (Org-wide)</option>
              <option value="__self__">My Usage Only</option>
              <optgroup label="Individual Users">
                {profiles.map(p => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.email})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>
        </div>
      )}

      {/* Quota Usage Bar */}
      {quota && (
        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Quota Usage</span>
              {isViewingSpecificUser && (
                <span className={cn(
                  'text-[10px] px-1.5 py-0.5 rounded-full font-medium',
                  quota.isCustomQuota
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-gray-200 text-gray-500'
                )}>
                  {quota.isCustomQuota ? 'Custom' : 'Org default'}
                </span>
              )}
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
              <span className="text-sm font-medium text-gray-700">
                {profileFilter === null ? 'Org Cost This Month' : 'Cost This Month'}
              </span>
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

      {/* Per-User Limits Editor (admin viewing a specific user) */}
      {isViewingSpecificUser && isOrgWideCapable && onUserQuotaChange && quota && (
        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <Pencil className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Per-User Limits</span>
            </div>
            {!editingUserLimits && (
              <button
                onClick={() => {
                  setUserQuotaInput(quota.isCustomQuota ? String(quota.limit) : '')
                  setUserBudgetInput(quota.isCustomBudget && quota.costBudgetCents ? (quota.costBudgetCents / 100).toFixed(2) : '')
                  setEditingUserLimits(true)
                }}
                className="text-xs text-teal-600 hover:text-teal-700 font-medium"
              >
                {quota.isCustomQuota || quota.isCustomBudget ? 'Edit Limits' : 'Set Custom Limits'}
              </button>
            )}
          </div>

          {!editingUserLimits ? (
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-gray-500">Quota</span>
                <p className="font-medium text-gray-800">
                  {quota.isCustomQuota
                    ? <>{quota.limit} calls <span className="text-amber-600 text-xs">(custom)</span></>
                    : <>{quota.limit} calls <span className="text-gray-400 text-xs">(org default)</span></>
                  }
                </p>
              </div>
              <div>
                <span className="text-xs text-gray-500">Budget</span>
                <p className="font-medium text-gray-800">
                  {quota.isCustomBudget && quota.costBudgetCents
                    ? <>{formatCost(quota.costBudgetCents)} <span className="text-amber-600 text-xs">(custom)</span></>
                    : quota.costBudgetCents
                      ? <>{formatCost(quota.costBudgetCents)} <span className="text-gray-400 text-xs">(org default)</span></>
                      : <span className="text-gray-400">No budget set</span>
                  }
                </p>
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <label className="text-xs text-gray-500 w-14 shrink-0">Quota</label>
                <input
                  type="number"
                  min="1"
                  value={userQuotaInput}
                  onChange={e => setUserQuotaInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') setEditingUserLimits(false) }}
                  placeholder={`Org default: ${quota.limit}`}
                  className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
                <span className="text-xs text-gray-400">calls/mo</span>
              </div>
              <div className="flex items-center gap-2">
                <label className="text-xs text-gray-500 w-14 shrink-0">Budget</label>
                <span className="text-xs text-gray-500">$</span>
                <input
                  type="number"
                  min="0"
                  step="0.50"
                  value={userBudgetInput}
                  onChange={e => setUserBudgetInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Escape') setEditingUserLimits(false) }}
                  placeholder="No limit"
                  className="flex-1 px-2 py-1 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                />
              </div>
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => {
                    const parsedQuota = parseInt(userQuotaInput)
                    const parsedBudget = parseFloat(userBudgetInput)
                    onUserQuotaChange(
                      profileFilter,
                      userQuotaInput.trim() && !isNaN(parsedQuota) && parsedQuota > 0 ? parsedQuota : null,
                      userBudgetInput.trim() && !isNaN(parsedBudget) && parsedBudget > 0 ? Math.round(parsedBudget * 100) : null,
                    )
                    setEditingUserLimits(false)
                  }}
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-white bg-teal-600 hover:bg-teal-700 rounded-lg"
                >
                  <Check className="h-3.5 w-3.5" />
                  Save
                </button>
                <button
                  onClick={() => setEditingUserLimits(false)}
                  className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-gray-600 hover:text-gray-800"
                >
                  <X className="h-3.5 w-3.5" />
                  Cancel
                </button>
                {(quota.isCustomQuota || quota.isCustomBudget) && (
                  <button
                    onClick={() => {
                      onUserQuotaChange(profileFilter, null, null)
                      setEditingUserLimits(false)
                    }}
                    className="inline-flex items-center gap-1 px-3 py-1 text-xs font-medium text-amber-600 hover:text-amber-700 ml-auto"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Reset to Org Default
                  </button>
                )}
              </div>
              <p className="text-[11px] text-gray-400">
                Leave blank to use the org-wide default. Custom limits override the org setting for this user only.
              </p>
            </div>
          )}
        </div>
      )}

      {/* Recent Activity Log */}
      {usage.length > 0 && (
        <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
          <button
            onClick={() => setActivityExpanded(prev => !prev)}
            className="flex items-center justify-between w-full text-left"
          >
            <div className="flex items-center gap-2">
              <List className="h-4 w-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Recent Activity</span>
              <span className="text-xs text-gray-400">{usage.length} call{usage.length !== 1 ? 's' : ''} this month</span>
            </div>
            {activityExpanded
              ? <ChevronUp className="h-4 w-4 text-gray-400" />
              : <ChevronDown className="h-4 w-4 text-gray-400" />
            }
          </button>

          {activityExpanded && (
            <div className="mt-3 space-y-1.5 max-h-80 overflow-y-auto">
              {usage.slice(0, 30).map(record => {
                const meta = ACTION_LABELS[record.action] || { label: record.action, color: 'bg-gray-500' }
                return (
                  <div
                    key={record.id}
                    className="flex items-center gap-2 px-2.5 py-2 bg-white rounded-lg border border-gray-100 text-xs"
                  >
                    {/* Action badge */}
                    <span className={cn(
                      'shrink-0 px-1.5 py-0.5 rounded text-white font-medium text-[10px]',
                      meta.color
                    )}>
                      {meta.label}
                    </span>
                    {/* Model */}
                    <span className="shrink-0 text-gray-400" title={record.model}>
                      {shortModelName(record.model)}
                    </span>
                    {/* Tokens */}
                    <span className="shrink-0 text-gray-400" title={`${record.input_tokens.toLocaleString()} in / ${record.output_tokens.toLocaleString()} out`}>
                      {formatTokens(record.input_tokens + record.output_tokens)} tok
                    </span>
                    {/* Spacer */}
                    <span className="flex-1" />
                    {/* Cost */}
                    <span className="shrink-0 font-semibold text-gray-700">
                      {formatCost(record.estimated_cost_cents)}
                    </span>
                    {/* Timestamp */}
                    <span className="shrink-0 text-gray-400 tabular-nums">
                      {getRelativeTime(new Date(record.created_at))}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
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
