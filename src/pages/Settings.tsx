/**
 * Settings Page (Phase 8)
 *
 * AI configuration and account settings for admins and founders.
 */

import { useState, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { Settings as SettingsIcon, Bot, Key, Cpu, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { useAuth } from '@/hooks/useAuth'
import { getAIConfig, saveAIConfig } from '@/services/ai/aiService'
import type { AIProvider } from '@/lib/types'

const PROVIDERS: { value: AIProvider; label: string; description: string }[] = [
  { value: 'openai', label: 'OpenAI', description: 'GPT-4o, GPT-4o-mini, GPT-3.5' },
  { value: 'anthropic', label: 'Anthropic', description: 'Claude 3.5 Sonnet, Claude 3 Haiku' },
  { value: 'none', label: 'Disabled', description: 'AI generation disabled' },
]

const MODELS: Record<AIProvider, { value: string; label: string }[]> = {
  openai: [
    { value: 'gpt-4o-mini', label: 'GPT-4o Mini (Recommended)' },
    { value: 'gpt-4o', label: 'GPT-4o' },
    { value: 'gpt-4-turbo', label: 'GPT-4 Turbo' },
    { value: 'gpt-3.5-turbo', label: 'GPT-3.5 Turbo' },
  ],
  anthropic: [
    { value: 'claude-3-haiku-20240307', label: 'Claude 3 Haiku (Recommended)' },
    { value: 'claude-3-5-sonnet-20241022', label: 'Claude 3.5 Sonnet' },
    { value: 'claude-3-sonnet-20240229', label: 'Claude 3 Sonnet' },
    { value: 'claude-3-opus-20240229', label: 'Claude 3 Opus' },
  ],
  none: [],
}

export function Settings() {
  const { user, canAccessSettings, canConfigureAI } = useAuth()

  const [provider, setProvider] = useState<AIProvider>('none')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('gpt-4o-mini')
  const [isEnabled, setIsEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [hasExistingKey, setHasExistingKey] = useState(false)

  useEffect(() => {
    async function loadConfig() {
      if (!user?.id) return

      try {
        const config = await getAIConfig(user.id)
        if (config) {
          setProvider(config.provider)
          setModel(config.model_preference)
          setIsEnabled(config.is_enabled)
          setHasExistingKey(!!config.api_key_encrypted)
        }
      } catch (error) {
        console.error('Failed to load AI config:', error)
      } finally {
        setLoading(false)
      }
    }

    loadConfig()
  }, [user?.id])

  // Permission check - must be after all hooks
  if (!canAccessSettings) {
    return <Navigate to="/" replace />
  }

  const handleProviderChange = (newProvider: AIProvider) => {
    setProvider(newProvider)
    // Set default model for the provider
    if (newProvider === 'openai') {
      setModel('gpt-4o-mini')
    } else if (newProvider === 'anthropic') {
      setModel('claude-3-haiku-20240307')
    }
    // Clear API key when changing providers
    setApiKey('')
    setHasExistingKey(false)
  }

  const handleSave = async () => {
    if (!user?.id) return

    setSaving(true)
    setMessage(null)

    try {
      // Only send the API key if it was changed (not placeholder)
      const keyToSave = apiKey.trim() || (hasExistingKey ? undefined : null)

      const result = await saveAIConfig(user.id, {
        provider,
        api_key_encrypted: keyToSave === undefined ? null : keyToSave,
        model_preference: model,
        is_enabled: provider !== 'none' && (!!apiKey.trim() || hasExistingKey),
      })

      if (result) {
        setMessage({ type: 'success', text: 'Settings saved successfully!' })
        if (apiKey.trim()) {
          setHasExistingKey(true)
          setApiKey('')
        }
      } else {
        setMessage({ type: 'error', text: 'Failed to save settings. Please try again.' })
      }
    } catch {
      setMessage({ type: 'error', text: 'An error occurred while saving.' })
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <PageContainer title="Settings" subtitle="Configure AI and account settings">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageContainer>
    )
  }

  return (
    <PageContainer
      title="Settings"
      subtitle="Configure AI and account settings"
    >
      <div className="max-w-2xl space-y-6">
        {/* AI Configuration Section */}
        <section className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-primary/10 rounded-lg">
              <Bot className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">AI Configuration</h2>
              <p className="text-sm text-gray-500">Configure your AI provider for content generation</p>
            </div>
          </div>

          {/* Provider Selection */}
          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <div className="flex items-center gap-2">
                <Cpu className="h-4 w-4" />
                AI Provider
              </div>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {PROVIDERS.map(p => (
                <button
                  key={p.value}
                  type="button"
                  onClick={() => handleProviderChange(p.value)}
                  disabled={!canConfigureAI}
                  className={`p-3 rounded-lg border-2 text-left transition-all ${
                    provider === p.value
                      ? 'border-primary bg-primary/5'
                      : 'border-gray-200 hover:border-gray-300'
                  } ${!canConfigureAI ? 'opacity-50 cursor-not-allowed' : ''}`}
                >
                  <div className="font-medium text-gray-900">{p.label}</div>
                  <div className="text-xs text-gray-500 mt-1">{p.description}</div>
                </button>
              ))}
            </div>
          </div>

          {/* API Key Input */}
          {provider !== 'none' && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <div className="flex items-center gap-2">
                  <Key className="h-4 w-4" />
                  API Key
                </div>
              </label>
              <div className="relative">
                <input
                  type="password"
                  value={apiKey}
                  onChange={e => setApiKey(e.target.value)}
                  placeholder={hasExistingKey ? '••••••••••••••••' : `Enter your ${provider === 'openai' ? 'OpenAI' : 'Anthropic'} API key`}
                  disabled={!canConfigureAI}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-gray-50 disabled:cursor-not-allowed"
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
          )}

          {/* Model Selection */}
          {provider !== 'none' && MODELS[provider].length > 0 && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Model
              </label>
              <select
                value={model}
                onChange={e => setModel(e.target.value)}
                disabled={!canConfigureAI}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary disabled:bg-gray-50 disabled:cursor-not-allowed"
              >
                {MODELS[provider].map(m => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {/* Status Message */}
          {message && (
            <div className={`flex items-center gap-2 p-3 rounded-lg mb-6 ${
              message.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            }`}>
              {message.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <AlertCircle className="h-5 w-5" />
              )}
              {message.text}
            </div>
          )}

          {/* Save Button */}
          <button
            onClick={handleSave}
            disabled={saving || !canConfigureAI}
            className="flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <SettingsIcon className="h-4 w-4" />
                Save Settings
              </>
            )}
          </button>
        </section>

        {/* Status Overview */}
        <section className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
          <h3 className="text-sm font-medium text-gray-700 mb-4">Current Status</h3>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-gray-500">Provider:</span>
              <span className="ml-2 font-medium text-gray-900 capitalize">{provider}</span>
            </div>
            <div>
              <span className="text-gray-500">Model:</span>
              <span className="ml-2 font-medium text-gray-900">{model}</span>
            </div>
            <div>
              <span className="text-gray-500">API Key:</span>
              <span className={`ml-2 font-medium ${hasExistingKey || apiKey ? 'text-green-600' : 'text-gray-400'}`}>
                {hasExistingKey || apiKey ? 'Configured' : 'Not set'}
              </span>
            </div>
            <div>
              <span className="text-gray-500">Status:</span>
              <span className={`ml-2 font-medium ${isEnabled ? 'text-green-600' : 'text-gray-400'}`}>
                {isEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>
        </section>
      </div>
    </PageContainer>
  )
}
