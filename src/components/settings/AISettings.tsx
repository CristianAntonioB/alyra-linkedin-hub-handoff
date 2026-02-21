import { useState } from 'react'
import { Bot, Cpu, Key, CheckCircle2, AlertCircle, Loader2, Mic, RefreshCw, Settings as SettingsIcon, Search, Pencil, X } from 'lucide-react'
import { cn, cardBase, formatDate } from '@/lib/utils'
import { PROVIDERS, MODELS } from './settingsConstants'
import { AIUsageTracker } from './AIUsageTracker'
import { ConfirmSaveDialog } from '@/components/common/ConfirmSaveDialog'
import type { AIProvider, VoiceProfileData } from '@/lib/types'
import type { AIUsageSummary, AIQuotaStatus } from '@/hooks/useAIUsage'
import type { TavilyUsageStatus } from '@/hooks/useTavilyUsage'

interface AISettingsProps {
  // AI Config
  provider: AIProvider
  apiKey: string
  model: string
  isEnabled: boolean
  hasExistingKey: boolean
  canConfigureAI: boolean
  saving: boolean
  message: { type: 'success' | 'error'; text: string } | null
  onProviderChange: (provider: AIProvider) => void
  onApiKeyChange: (key: string) => void
  onModelChange: (model: string) => void
  onSave: () => void
  onCancelEdit: () => void
  // Web Research
  webResearchEnabled: boolean
  onWebResearchToggle: (enabled: boolean) => void
  tavilyUsage: TavilyUsageStatus | null
  // Usage Tracker
  usageSummary: AIUsageSummary | null
  usageQuota: AIQuotaStatus | null
  usageLoading: boolean
  usageLastUpdatedAt: Date | null
  onUsageRefresh: () => void
  costBudgetCents: number | null
  onCostBudgetChange: (cents: number | null) => void
  // Voice Profile
  voiceData: VoiceProfileData | null
  postsAnalyzed: number
  lastTrainedAt: string | null
  voiceLoading: boolean
  voiceError: string | null
  isTraining: boolean
  canTrain: boolean
  eligiblePostCount: number | null
  minPostsForAnalysis: number
  onRetrain: () => void
}

export function AISettings({
  provider, apiKey, model, isEnabled, hasExistingKey, canConfigureAI, saving, message,
  onProviderChange, onApiKeyChange, onModelChange, onSave, onCancelEdit,
  webResearchEnabled, onWebResearchToggle, tavilyUsage,
  usageSummary, usageQuota, usageLoading, usageLastUpdatedAt, onUsageRefresh,
  costBudgetCents, onCostBudgetChange,
  voiceData, postsAnalyzed, lastTrainedAt, voiceLoading, voiceError, isTraining, canTrain,
  eligiblePostCount, minPostsForAnalysis, onRetrain,
}: AISettingsProps) {
  const [editing, setEditing] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  // If AI hasn't been configured yet, allow editing (first-time setup)
  const isAlreadyConfigured = hasExistingKey && provider !== 'none'
  const locked = isAlreadyConfigured && !editing

  const handleCancelEdit = () => {
    setEditing(false)
    onCancelEdit()
  }

  const handleSaveClick = () => {
    setConfirmOpen(true)
  }

  const handleConfirmSave = () => {
    setConfirmOpen(false)
    onSave()
    setEditing(false)
  }

  return (
    <div className={cn(cardBase, 'p-6')}>
      {/* AI Configuration Header */}
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-accent-500 to-accent-700" />
        <div className="p-2 bg-accent-50 rounded-lg">
          <Bot className="h-5 w-5 text-accent-600" />
        </div>
        <div className="flex-1">
          <h2 className="text-lg font-semibold text-gray-900">AI Configuration</h2>
          <p className="text-sm text-gray-500">Configure your AI provider for content generation</p>
        </div>
        {locked && (
          <button
            onClick={() => setEditing(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-accent-600 bg-accent-50 border border-accent-200 rounded-lg hover:bg-accent-100 transition-colors"
          >
            <Pencil className="h-3.5 w-3.5" />
            Edit Configuration
          </button>
        )}
      </div>

      {/* Provider Selection */}
      <div className="mb-6">
        <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-3">
          <Cpu className="h-4 w-4" />
          AI Provider
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {PROVIDERS.map(p => (
            <button
              key={p.value}
              type="button"
              onClick={() => onProviderChange(p.value)}
              disabled={!canConfigureAI || locked}
              className={cn(
                'relative p-4 rounded-xl border-2 text-left transition-all duration-200',
                provider === p.value
                  ? 'border-primary-500 bg-primary-50 shadow-sm'
                  : 'border-gray-200 hover:border-gray-300 hover:shadow-card',
                (!canConfigureAI || locked) && 'opacity-50 cursor-not-allowed'
              )}
            >
              <div className={cn(
                'h-10 w-10 rounded-lg flex items-center justify-center mb-3',
                p.value === 'openai' ? 'bg-green-100' :
                p.value === 'anthropic' ? 'bg-orange-100' :
                'bg-gray-100'
              )}>
                <Bot className={cn('h-5 w-5',
                  p.value === 'openai' ? 'text-green-600' :
                  p.value === 'anthropic' ? 'text-orange-600' :
                  'text-gray-400'
                )} />
              </div>
              <div className="font-semibold text-gray-900">{p.label}</div>
              <div className="text-xs text-gray-500 mt-1">{p.description}</div>
              {provider === p.value && (
                <CheckCircle2 className="absolute top-3 right-3 h-5 w-5 text-primary-500" />
              )}
            </button>
          ))}
        </div>
      </div>

      {/* API Key + Model — 2 column */}
      {provider !== 'none' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
          <div>
            <label className="flex items-center gap-2 text-sm font-medium text-gray-700 mb-1.5">
              <Key className="h-4 w-4" />
              API Key
            </label>
            <div className="relative">
              <input
                type="password"
                value={apiKey}
                onChange={e => onApiKeyChange(e.target.value)}
                placeholder={hasExistingKey ? '••••••••••••••••' : `Enter your ${provider === 'openai' ? 'OpenAI' : 'Anthropic'} API key`}
                disabled={!canConfigureAI || locked}
                className={cn(
                  'w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl transition-all duration-200 placeholder:text-gray-400',
                  locked
                    ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
                    : 'bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:bg-gray-50 disabled:cursor-not-allowed'
                )}
              />
              {hasExistingKey && !apiKey && (
                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                  <CheckCircle2 className="h-5 w-5 text-green-500" />
                </div>
              )}
            </div>
            <p className="text-xs text-gray-500 mt-1">
              {provider === 'openai'
                ? 'Get your API key from platform.openai.com'
                : 'Get your API key from console.anthropic.com'}
            </p>
          </div>

          {MODELS[provider].length > 0 && (
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Model
              </label>
              <select
                value={model}
                onChange={e => onModelChange(e.target.value)}
                disabled={!canConfigureAI || locked}
                className={cn(
                  'w-full px-4 py-2.5 text-sm border border-gray-200 rounded-xl transition-all duration-200',
                  locked
                    ? 'bg-gray-50 text-gray-500 cursor-not-allowed'
                    : 'bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 disabled:bg-gray-50 disabled:cursor-not-allowed'
                )}
              >
                {MODELS[provider].map(m => (
                  <option key={m.value} value={m.value}>{m.label}</option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {/* Status message */}
      {message && (
        <div className={cn(
          'flex items-center gap-2 p-3 rounded-xl mb-6 text-sm',
          message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
        )}>
          {message.type === 'success' ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertCircle className="h-4 w-4 shrink-0" />}
          {message.text}
        </div>
      )}

      {/* Inline status strip */}
      <div className="flex items-center gap-4 mb-6 p-3 rounded-xl bg-gray-50 border border-gray-100 text-sm">
        <div className="flex items-center gap-2">
          <span className="text-gray-500">API Key:</span>
          <span className={`font-medium ${hasExistingKey || apiKey ? 'text-green-600' : 'text-gray-400'}`}>
            {hasExistingKey || apiKey ? 'Configured' : 'Not set'}
          </span>
        </div>
        <div className="h-4 w-px bg-gray-200" />
        <div className="flex items-center gap-2">
          <span className="text-gray-500">Status:</span>
          <span className={`font-medium ${isEnabled ? 'text-green-600' : 'text-gray-400'}`}>
            {isEnabled ? 'Enabled' : 'Disabled'}
          </span>
        </div>
      </div>

      {/* Save button */}
      {!locked && (
        <div className="pt-4 border-t border-gray-100 flex items-center gap-3">
          <button
            onClick={handleSaveClick}
            disabled={saving || !canConfigureAI}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-primary-600 text-white rounded-xl text-sm font-medium hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <SettingsIcon className="h-4 w-4" />
                Save AI Settings
              </>
            )}
          </button>
          {editing && (
            <button
              onClick={handleCancelEdit}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 text-sm font-medium text-gray-600 bg-gray-100 rounded-xl hover:bg-gray-200 transition-colors"
            >
              <X className="h-4 w-4" />
              Cancel
            </button>
          )}
        </div>
      )}

      {/* ─── API Usage & Cost Tracker Sub-section ─── */}
      {provider !== 'none' && isEnabled && (
        <div className="mt-6 pt-6 border-t border-gray-100">
          <AIUsageTracker
            summary={usageSummary}
            quota={usageQuota}
            loading={usageLoading}
            lastUpdatedAt={usageLastUpdatedAt}
            onRefresh={onUsageRefresh}
            costBudgetCents={costBudgetCents}
            onCostBudgetChange={onCostBudgetChange}
            canConfigure={canConfigureAI}
          />
        </div>
      )}

      {/* ─── Web Research Sub-section ─── */}
      {provider !== 'none' && isEnabled && (
        <div className="mt-6 pt-6 border-t border-gray-100">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Search className="h-5 w-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-gray-900">LinkedIn Content Research</h3>
                <p className="text-xs text-gray-500">
                  Search the web for proven LinkedIn content patterns before each AI generation
                </p>
              </div>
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
          <p className="mt-2 text-xs text-gray-400 ml-[52px]">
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
      )}

      {/* ─── Voice Profile Sub-section ─── */}
      <div id="settings-voice" className="mt-8 pt-8 border-t border-gray-100 scroll-mt-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="h-10 w-1 rounded-full bg-gradient-to-b from-amber-400 to-amber-600" />
          <div className="p-2 bg-amber-50 rounded-lg">
            <Mic className="h-5 w-5 text-amber-600" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-gray-900">Voice Profile</h3>
            <p className="text-sm text-gray-500">Train AI to write in your unique voice and style</p>
          </div>
        </div>

        {voiceLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
          </div>
        ) : voiceData ? (
          <div className="space-y-4">
            {/* Voice summary */}
            <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
              <p className="text-sm text-amber-900 font-medium mb-1">Your Writing Voice</p>
              <p className="text-sm text-amber-800">{voiceData.summary}</p>
            </div>

            {/* Voice traits */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {voiceData.tone && voiceData.tone.length > 0 && (
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs font-medium text-gray-500 mb-2">Tone</p>
                  <div className="flex flex-wrap gap-1.5">
                    {voiceData.tone.map((t: string) => (
                      <span key={t} className="px-2.5 py-1 text-xs bg-amber-50 border border-amber-200 rounded-full text-amber-700 font-medium">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
              {voiceData.sentence_style && (
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs font-medium text-gray-500 mb-2">Sentence Style</p>
                  <p className="text-sm text-gray-700">
                    {voiceData.sentence_style.avg_length} length, {voiceData.sentence_style.variety} variety
                    {voiceData.sentence_style.uses_fragments ? ', uses fragments' : ''}
                  </p>
                </div>
              )}
              {voiceData.hook_style && (
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs font-medium text-gray-500 mb-2">Hook Style</p>
                  <p className="text-sm text-gray-700">{voiceData.hook_style}</p>
                </div>
              )}
              {voiceData.cta_style && (
                <div className="p-3 bg-gray-50 rounded-xl">
                  <p className="text-xs font-medium text-gray-500 mb-2">CTA Style</p>
                  <p className="text-sm text-gray-700">{voiceData.cta_style}</p>
                </div>
              )}
            </div>

            {/* Stats */}
            <div className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 border border-gray-100 text-sm">
              <div className="flex items-center gap-2">
                <span className="text-gray-500">Posts analyzed:</span>
                <span className="font-medium text-gray-700">{postsAnalyzed}</span>
              </div>
              {lastTrainedAt && (
                <>
                  <div className="h-4 w-px bg-gray-200" />
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500">Last trained:</span>
                    <span className="font-medium text-gray-700">{formatDate(lastTrainedAt)}</span>
                  </div>
                </>
              )}
            </div>
          </div>
        ) : (
          <div className="text-center py-6">
            <p className="text-sm text-gray-500 mb-2">
              No voice profile yet. Train one from your published posts so AI-generated content matches your unique writing style.
            </p>
            {eligiblePostCount !== null && (
              <p className={`text-sm ${canTrain ? 'text-green-600' : 'text-amber-600'}`}>
                {eligiblePostCount} of {minPostsForAnalysis} required posts with content available for analysis.
              </p>
            )}
          </div>
        )}

        {voiceError && (
          <div className="flex items-center gap-2 p-3 rounded-xl mt-4 bg-red-50 text-red-700 text-sm">
            <AlertCircle className="h-4 w-4 shrink-0" />
            {voiceError}
          </div>
        )}

        <button
          onClick={onRetrain}
          disabled={isTraining || !canTrain}
          className="mt-4 inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {isTraining ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Analyzing your posts...
            </>
          ) : (
            <>
              <RefreshCw className="h-4 w-4" />
              {voiceData ? 'Retrain Voice Profile' : 'Train Voice Profile'}
            </>
          )}
        </button>
      </div>

      {/* Confirmation dialog */}
      <ConfirmSaveDialog
        isOpen={confirmOpen}
        title="Update AI Configuration"
        message="Are you sure you want to update your AI settings? Incorrect API keys or provider changes may temporarily disable AI-powered features."
        loading={saving}
        onConfirm={handleConfirmSave}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  )
}
