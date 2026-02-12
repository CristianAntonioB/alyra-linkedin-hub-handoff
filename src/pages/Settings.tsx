/**
 * Settings Page (Phase 8)
 *
 * AI configuration, user management, and account settings for admins and founders.
 */

import { useState, useEffect } from 'react'
import { Navigate } from 'react-router-dom'
import { Settings as SettingsIcon, Bot, Key, Cpu, AlertCircle, CheckCircle2, Loader2, Users, Linkedin, Unlink, AlertTriangle, User as UserIcon, ExternalLink, Mic, RefreshCw } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { useAuth } from '@/hooks/useAuth'
import { useUserManagement } from '@/hooks/useUserManagement'
import { useLinkedInConnection } from '@/hooks/useLinkedInConnection'
import { useLinkedInAppConfig } from '@/hooks/useLinkedInAppConfig'
import { useVoiceProfile } from '@/hooks/useVoiceProfile'
import { NotificationPreferences } from '@/components/settings/NotificationPreferences'
import { supabase } from '@/lib/supabase'
import { getAIConfig, saveAIConfig } from '@/services/ai/aiService'
import { formatDate } from '@/lib/utils'
import type { AIProvider, NotificationPrefs, UserRole } from '@/lib/types'

const ROLES: { value: UserRole; label: string }[] = [
  { value: 'founder', label: 'Founder' },
  { value: 'content_lead', label: 'Content Lead' },
  { value: 'admin', label: 'Admin' },
]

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
  const { user, profile, canAccessSettings, canConfigureAI, canManageUsers, isAdmin, refreshProfile } = useAuth()
  const { users, loading: usersLoading, updating, updateUserRole } = useUserManagement()
  const {
    teamConnection,
    isTeamConnected,
    isTeamExpired,
    isOAuthReady,
    isLoading: linkedInLoading,
    error: linkedInError,
    connectAsTeam,
    disconnectTeam,
  } = useLinkedInConnection()
  const {
    config: linkedInAppConfig,
    isConfigured: isLinkedInAppConfigured,
    hasExistingSecret: hasExistingLinkedInSecret,
    save: saveLinkedInConfig,
    message: linkedInConfigMessage,
  } = useLinkedInAppConfig()

  const {
    voiceData,
    postsAnalyzed,
    lastTrainedAt,
    loading: voiceLoading,
    error: voiceError,
    isTraining,
    retrain,
    eligiblePostCount,
    MIN_POSTS_FOR_ANALYSIS,
  } = useVoiceProfile()

  const canTrain = eligiblePostCount !== null && eligiblePostCount >= MIN_POSTS_FOR_ANALYSIS

  // LinkedIn API config form state
  const [liClientId, setLiClientId] = useState('')
  const [liClientSecret, setLiClientSecret] = useState('')
  const [liRedirectUri, setLiRedirectUri] = useState('')
  const [savingLinkedIn, setSavingLinkedIn] = useState(false)

  // Profile editor state
  const [profileName, setProfileName] = useState('')
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({})

  // AI config state
  const [provider, setProvider] = useState<AIProvider>('none')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('gpt-4o-mini')
  const [isEnabled, setIsEnabled] = useState(false)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [hasExistingKey, setHasExistingKey] = useState(false)
  const [userMessage, setUserMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Sync profile state when profile loads
  useEffect(() => {
    if (profile) {
      setProfileName(profile.name)
      setNotifPrefs(profile.notification_prefs ?? {})
    }
  }, [profile])

  // Sync LinkedIn app config state when it loads
  useEffect(() => {
    if (linkedInAppConfig) {
      setLiClientId(linkedInAppConfig.client_id)
      setLiRedirectUri(linkedInAppConfig.redirect_uri)
    }
  }, [linkedInAppConfig])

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

  const handleProfileSave = async () => {
    if (!user?.id) return
    const trimmed = profileName.trim()
    if (!trimmed) {
      setProfileMessage({ type: 'error', text: 'Name cannot be empty.' })
      return
    }

    setSavingProfile(true)
    setProfileMessage(null)

    const { error } = await supabase
      .from('profiles')
      .update({ name: trimmed })
      .eq('id', user.id)

    setSavingProfile(false)

    if (error) {
      setProfileMessage({ type: 'error', text: 'Failed to update profile.' })
      return
    }

    await refreshProfile()
    setProfileMessage({ type: 'success', text: 'Profile updated.' })
    setTimeout(() => setProfileMessage(null), 3000)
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
      const keyToSave = apiKey.trim() || (hasExistingKey ? undefined : null)
      const willBeEnabled = provider !== 'none' && (!!apiKey.trim() || hasExistingKey)

      const success = await saveAIConfig(user.id, {
        provider,
        api_key_encrypted: keyToSave,
        model_preference: model,
        is_enabled: willBeEnabled,
      })

      if (success) {
        setMessage({ type: 'success', text: 'AI configuration saved!' })
        setIsEnabled(willBeEnabled)
        if (apiKey.trim()) {
          setHasExistingKey(true)
        }
        setApiKey('')
      } else {
        setMessage({ type: 'error', text: 'Failed to save settings. Please try again.' })
      }
    } catch {
      setMessage({ type: 'error', text: 'An error occurred while saving.' })
    } finally {
      setSaving(false)
    }
  }

  const handleLinkedInConfigSave = async () => {
    if (!liClientId.trim() || !liRedirectUri.trim()) return
    if (!liClientSecret.trim() && !hasExistingLinkedInSecret) return

    setSavingLinkedIn(true)
    await saveLinkedInConfig({
      client_id: liClientId.trim(),
      client_secret: liClientSecret.trim(),
      redirect_uri: liRedirectUri.trim(),
    })
    if (liClientSecret.trim()) {
      setLiClientSecret('')
    }
    setSavingLinkedIn(false)
  }

  const handleRoleChange = async (userId: string, newRole: UserRole) => {
    setUserMessage(null)
    const result = await updateUserRole(userId, newRole)
    if (result.success) {
      setUserMessage({ type: 'success', text: 'User role updated successfully!' })
    } else {
      setUserMessage({ type: 'error', text: result.error || 'Failed to update user role.' })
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
        {/* Profile Editor Section */}
        <section className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-primary/10 rounded-lg">
              <UserIcon className="h-5 w-5 text-primary" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Profile</h2>
              <p className="text-sm text-gray-500">Manage your personal information</p>
            </div>
          </div>

          <div className="space-y-4">
            {/* Name */}
            <div>
              <label htmlFor="profile-name" className="block text-sm font-medium text-gray-700 mb-1">
                Name
              </label>
              <input
                id="profile-name"
                type="text"
                value={profileName}
                onChange={e => setProfileName(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
              />
            </div>

            {/* Email (read-only) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email
              </label>
              <input
                type="text"
                value={profile?.email ?? ''}
                readOnly
                className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
              />
            </div>

            {/* Role (read-only for non-admins) */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Role
              </label>
              {isAdmin ? (
                <select
                  value={profile?.role ?? 'content_lead'}
                  disabled
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                >
                  {ROLES.map(r => (
                    <option key={r.value} value={r.value}>{r.label}</option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={ROLES.find(r => r.value === profile?.role)?.label ?? profile?.role ?? ''}
                  readOnly
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg bg-gray-50 text-gray-500 cursor-not-allowed"
                />
              )}
              {!isAdmin && (
                <p className="text-xs text-gray-400 mt-1">Contact an admin to change your role</p>
              )}
            </div>
          </div>

          {/* Profile Message */}
          {profileMessage && (
            <div className={`flex items-center gap-2 p-3 rounded-lg mt-4 ${
              profileMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
            }`}>
              {profileMessage.type === 'success' ? (
                <CheckCircle2 className="h-5 w-5" />
              ) : (
                <AlertCircle className="h-5 w-5" />
              )}
              {profileMessage.text}
            </div>
          )}

          <button
            onClick={handleProfileSave}
            disabled={savingProfile || profileName.trim() === profile?.name}
            className="mt-4 flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {savingProfile ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              'Save Profile'
            )}
          </button>
        </section>

        {/* Notification Preferences Section */}
        {user?.id && (
          <NotificationPreferences
            userId={user.id}
            prefs={notifPrefs}
            onUpdate={(updated) => {
              setNotifPrefs(updated)
              refreshProfile()
            }}
          />
        )}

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

          {/* Inline Status Strip */}
          <div className="flex items-center gap-4 mb-6 p-3 rounded-lg bg-gray-50 border border-gray-100">
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500">API Key:</span>
              <span className={`font-medium ${hasExistingKey || apiKey ? 'text-green-600' : 'text-gray-400'}`}>
                {hasExistingKey || apiKey ? 'Configured' : 'Not set'}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm">
              <span className="text-gray-500">Status:</span>
              <span className={`font-medium ${isEnabled ? 'text-green-600' : 'text-gray-400'}`}>
                {isEnabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>
          </div>

          {/* Save Button */}
          <div className="pt-4 mt-2 border-t border-gray-100">
            <button
              onClick={handleSave}
              disabled={saving || !canConfigureAI}
              className="flex items-center justify-center gap-2 w-full px-6 py-2.5 bg-primary text-white rounded-lg font-medium hover:bg-primary-dark transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
          </div>
        </section>

        {/* Voice Profile Section */}
        <section className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-amber-100 rounded-lg">
              <Mic className="h-5 w-5 text-amber-600" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-gray-900">Voice Profile</h2>
              <p className="text-sm text-gray-500">Train AI to write in your unique voice and style</p>
            </div>
          </div>

          {voiceLoading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
            </div>
          ) : voiceData ? (
            <div className="space-y-4">
              {/* Voice Summary */}
              <div className="p-4 bg-amber-50 border border-amber-200 rounded-lg">
                <p className="text-sm text-amber-900 font-medium mb-1">Your Writing Voice</p>
                <p className="text-sm text-amber-800">{voiceData.summary}</p>
              </div>

              {/* Voice Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {voiceData.tone && voiceData.tone.length > 0 && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-gray-500 mb-1">Tone</p>
                    <div className="flex flex-wrap gap-1">
                      {voiceData.tone.map((t: string) => (
                        <span key={t} className="px-2 py-0.5 text-xs bg-white border border-gray-200 rounded-md text-gray-700">{t}</span>
                      ))}
                    </div>
                  </div>
                )}
                {voiceData.sentence_style && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-gray-500 mb-1">Sentence Style</p>
                    <p className="text-sm text-gray-700">
                      {voiceData.sentence_style.avg_length} length, {voiceData.sentence_style.variety} variety
                      {voiceData.sentence_style.uses_fragments ? ', uses fragments' : ''}
                    </p>
                  </div>
                )}
                {voiceData.hook_style && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-gray-500 mb-1">Hook Style</p>
                    <p className="text-sm text-gray-700">{voiceData.hook_style}</p>
                  </div>
                )}
                {voiceData.cta_style && (
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <p className="text-xs font-medium text-gray-500 mb-1">CTA Style</p>
                    <p className="text-sm text-gray-700">{voiceData.cta_style}</p>
                  </div>
                )}
              </div>

              {/* Stats */}
              <div className="flex items-center gap-4 p-3 rounded-lg bg-gray-50 border border-gray-100 text-sm">
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Posts analyzed:</span>
                  <span className="font-medium text-gray-700">{postsAnalyzed}</span>
                </div>
                {lastTrainedAt && (
                  <div className="flex items-center gap-2">
                    <span className="text-gray-500">Last trained:</span>
                    <span className="font-medium text-gray-700">{formatDate(lastTrainedAt)}</span>
                  </div>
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
                  {eligiblePostCount} of {MIN_POSTS_FOR_ANALYSIS} required posts with content available for analysis.
                </p>
              )}
            </div>
          )}

          {voiceError && (
            <div className="flex items-center gap-2 p-3 rounded-lg mt-4 bg-red-50 text-red-700">
              <AlertCircle className="h-5 w-5" />
              {voiceError}
            </div>
          )}

          <button
            onClick={retrain}
            disabled={isTraining || !canTrain}
            className="mt-4 flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2 bg-amber-500 text-white rounded-lg font-medium hover:bg-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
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
        </section>

        {/* LinkedIn API Configuration Section */}
        {canConfigureAI && (
          <section className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-[#0a66c2]/10 rounded-lg">
                <Key className="h-5 w-5 text-[#0a66c2]" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">LinkedIn API Configuration</h2>
                <p className="text-sm text-gray-500">Configure your LinkedIn Developer App credentials</p>
              </div>
            </div>

            <div className="space-y-4">
              {/* Client ID */}
              <div>
                <label htmlFor="li-client-id" className="block text-sm font-medium text-gray-700 mb-1">
                  Client ID
                </label>
                <input
                  id="li-client-id"
                  type="text"
                  value={liClientId}
                  onChange={e => setLiClientId(e.target.value)}
                  placeholder="Enter your LinkedIn app Client ID"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]"
                />
              </div>

              {/* Client Secret */}
              <div>
                <label htmlFor="li-client-secret" className="block text-sm font-medium text-gray-700 mb-1">
                  Client Secret
                </label>
                <div className="relative">
                  <input
                    id="li-client-secret"
                    type="password"
                    value={liClientSecret}
                    onChange={e => setLiClientSecret(e.target.value)}
                    placeholder={hasExistingLinkedInSecret ? '••••••••••••••••' : 'Enter your LinkedIn app Client Secret'}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]"
                  />
                  {hasExistingLinkedInSecret && !liClientSecret && (
                    <div className="absolute right-3 top-1/2 -translate-y-1/2">
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    </div>
                  )}
                </div>
              </div>

              {/* Redirect URI */}
              <div>
                <label htmlFor="li-redirect-uri" className="block text-sm font-medium text-gray-700 mb-1">
                  Redirect URI
                </label>
                <input
                  id="li-redirect-uri"
                  type="text"
                  value={liRedirectUri}
                  onChange={e => setLiRedirectUri(e.target.value)}
                  placeholder={`${window.location.origin}/auth/linkedin/callback`}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#0a66c2]/20 focus:border-[#0a66c2]"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Must match the redirect URI configured in your LinkedIn Developer App.
                </p>
              </div>
            </div>

            {/* Status */}
            <div className="mt-4 flex items-center gap-2">
              <span className="text-sm text-gray-500">Status:</span>
              <span className={`text-sm font-medium ${isLinkedInAppConfigured ? 'text-green-600' : 'text-gray-400'}`}>
                {isLinkedInAppConfigured ? 'Configured' : 'Not configured'}
              </span>
            </div>

            {/* Message */}
            {linkedInConfigMessage && (
              <div className={`flex items-center gap-2 p-3 rounded-lg mt-4 ${
                linkedInConfigMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              }`}>
                {linkedInConfigMessage.type === 'success' ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <AlertCircle className="h-5 w-5" />
                )}
                {linkedInConfigMessage.text}
              </div>
            )}

            <div className="mt-4 flex items-center gap-4">
              <button
                onClick={handleLinkedInConfigSave}
                disabled={savingLinkedIn || !liClientId.trim() || !liRedirectUri.trim() || (!liClientSecret.trim() && !hasExistingLinkedInSecret)}
                className="flex items-center justify-center gap-2 w-full sm:w-auto px-6 py-2 bg-[#0a66c2] text-white rounded-lg font-medium hover:bg-[#004182] transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {savingLinkedIn ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Linkedin className="h-4 w-4" />
                    Save Credentials
                  </>
                )}
              </button>
              <a
                href="https://www.linkedin.com/developers/apps"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-sm text-[#0a66c2] hover:underline"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                LinkedIn Developer Portal
              </a>
            </div>
          </section>
        )}

        {/* LinkedIn Integration Section */}
        {canConfigureAI && isOAuthReady && (
          <section className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-[#0a66c2]/10 rounded-lg">
                <Linkedin className="h-5 w-5 text-[#0a66c2]" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">LinkedIn Integration</h2>
                <p className="text-sm text-gray-500">Connect a team LinkedIn account for publishing posts</p>
              </div>
            </div>

            {linkedInLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-[#0a66c2]" />
              </div>
            ) : isTeamConnected ? (
              <div className="space-y-4">
                {/* Connection Status */}
                <div className={`flex items-center gap-3 p-4 rounded-lg border ${
                  isTeamExpired
                    ? 'bg-amber-50 border-amber-200'
                    : 'bg-green-50 border-green-200'
                }`}>
                  {isTeamExpired ? (
                    <AlertTriangle className="h-5 w-5 text-amber-600" />
                  ) : (
                    <CheckCircle2 className="h-5 w-5 text-green-600" />
                  )}
                  <div className="flex-1">
                    <p className={`font-medium ${isTeamExpired ? 'text-amber-800' : 'text-green-800'}`}>
                      {isTeamExpired ? 'Token Expired' : 'LinkedIn Connected'}
                    </p>
                    <p className={`text-sm ${isTeamExpired ? 'text-amber-600' : 'text-green-600'}`}>
                      Member ID: {teamConnection?.linkedin_member_id}
                    </p>
                    {teamConnection?.token_expires_at && (
                      <p className={`text-xs mt-1 ${isTeamExpired ? 'text-amber-500' : 'text-green-500'}`}>
                        {isTeamExpired ? 'Expired' : 'Expires'}: {formatDate(teamConnection.token_expires_at)}
                      </p>
                    )}
                  </div>
                </div>

                {isTeamExpired && (
                  <div className="flex items-start gap-2 p-3 bg-amber-50 border border-amber-200 rounded-lg">
                    <AlertCircle className="h-4 w-4 text-amber-600 mt-0.5" />
                    <p className="text-sm text-amber-700">
                      Your LinkedIn token has expired. Please reconnect to continue publishing posts.
                    </p>
                  </div>
                )}

                {/* Team Connection Info */}
                <div className="p-4 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center gap-2 mb-2">
                    <Users className="h-4 w-4 text-blue-600" />
                    <span className="text-sm font-medium text-blue-800">Team-wide Connection</span>
                  </div>
                  <p className="text-sm text-blue-700">
                    All team members can publish posts using this LinkedIn account when scheduling content.
                  </p>
                </div>

                {/* Disconnect Button */}
                <button
                  onClick={disconnectTeam}
                  className="flex items-center gap-2 px-4 py-2 text-red-600 bg-red-50 border border-red-200 rounded-lg hover:bg-red-100 transition-colors"
                >
                  <Unlink className="h-4 w-4" />
                  Disconnect LinkedIn
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {linkedInError && (
                  <div className="flex items-center gap-2 p-3 bg-red-50 border border-red-200 rounded-lg">
                    <AlertCircle className="h-4 w-4 text-red-600" />
                    <p className="text-sm text-red-700">{linkedInError}</p>
                  </div>
                )}

                <div className="text-center py-4">
                  <p className="text-gray-600 mb-4">
                    Connect your LinkedIn account to enable direct post publishing for the entire team.
                  </p>
                  <button
                    onClick={connectAsTeam}
                    className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0a66c2] text-white rounded-lg font-medium hover:bg-[#004182] transition-colors"
                  >
                    <Linkedin className="h-5 w-5" />
                    Connect Team LinkedIn Account
                  </button>
                </div>

                <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg">
                  <p className="text-sm text-gray-600">
                    <strong>Note:</strong> This will create a shared LinkedIn connection that all team members
                    can use when scheduling posts. Only admins and founders can manage this connection.
                  </p>
                </div>
              </div>
            )}
          </section>
        )}

        {/* User Management Section (Admin Only) */}
        {canManageUsers && (
          <section className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
            <div className="flex items-center gap-3 mb-6">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Users className="h-5 w-5 text-primary" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">User Management</h2>
                <p className="text-sm text-gray-500">Manage user roles and permissions</p>
              </div>
            </div>

            {/* User Message */}
            {userMessage && (
              <div className={`flex items-center gap-2 p-3 rounded-lg mb-6 ${
                userMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'
              }`}>
                {userMessage.type === 'success' ? (
                  <CheckCircle2 className="h-5 w-5" />
                ) : (
                  <AlertCircle className="h-5 w-5" />
                )}
                {userMessage.text}
              </div>
            )}

            {usersLoading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-6 w-6 animate-spin text-primary" />
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-gray-200">
                      <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">User</th>
                      <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">Email</th>
                      <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">Role</th>
                      <th className="text-left py-3 px-2 text-xs font-medium text-gray-500 uppercase tracking-wider">Created</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {users.map((u) => {
                      const isCurrentUser = u.id === user?.id
                      const isUpdating = updating === u.id
                      return (
                        <tr key={u.id} className="hover:bg-gray-50">
                          <td className="py-3 px-2">
                            <div className="flex items-center gap-3">
                              {u.avatar_url ? (
                                <img
                                  src={u.avatar_url}
                                  alt={u.name}
                                  className="h-8 w-8 rounded-full object-cover"
                                />
                              ) : (
                                <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
                                  <span className="text-sm font-medium text-primary">
                                    {u.name.charAt(0).toUpperCase()}
                                  </span>
                                </div>
                              )}
                              <span className="font-medium text-gray-900">{u.name}</span>
                              {isCurrentUser && (
                                <span className="text-xs text-gray-400">(you)</span>
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-2 text-sm text-gray-600">{u.email}</td>
                          <td className="py-3 px-2">
                            <div className="relative">
                              <select
                                value={u.role}
                                onChange={(e) => handleRoleChange(u.id, e.target.value as UserRole)}
                                disabled={isCurrentUser || isUpdating}
                                className={`text-sm px-3 py-1.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary ${
                                  isCurrentUser ? 'bg-gray-50 cursor-not-allowed opacity-60' : ''
                                } ${isUpdating ? 'opacity-50' : ''}`}
                              >
                                {ROLES.map((r) => (
                                  <option key={r.value} value={r.value}>
                                    {r.label}
                                  </option>
                                ))}
                              </select>
                              {isUpdating && (
                                <Loader2 className="absolute right-8 top-1/2 -translate-y-1/2 h-4 w-4 animate-spin text-primary" />
                              )}
                            </div>
                          </td>
                          <td className="py-3 px-2 text-sm text-gray-500">
                            {formatDate(u.created_at)}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </div>
    </PageContainer>
  )
}
