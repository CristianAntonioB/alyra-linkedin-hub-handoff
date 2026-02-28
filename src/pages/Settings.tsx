// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Settings Page — Revamped UI
 *
 * Scroll-spy sidebar navigation with grouped sections,
 * hero banner, and visual accent bars per category.
 */

import { useState, useEffect, useMemo, useRef } from 'react'
import { Loader2 } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { useAuth } from '@/hooks/useAuth'
import { useUserManagement } from '@/hooks/useUserManagement'
import { useLinkedInConnection } from '@/hooks/useLinkedInConnection'
import { useLinkedInAppConfig } from '@/hooks/useLinkedInAppConfig'
import { useVoiceProfile } from '@/hooks/useVoiceProfile'
import { useAIUsage } from '@/hooks/useAIUsage'
import { useTavilyUsage } from '@/hooks/useTavilyUsage'
import { useSettingsNav } from '@/hooks/useSettingsNav'
import { cn, cardBase } from '@/lib/utils'
import { supabase } from '@/lib/supabase'
import { getAIConfig, saveAIConfig, saveUserQuota } from '@/services/ai/aiService'
import { saveBrandingConfig } from '@/services/brandingService'
import { useBranding } from '@/hooks/useBranding'
import { BRANDING_DEFAULTS } from '@/contexts/brandingTypes'
import type { AIProvider, FeatureHighlight, NotificationPrefs } from '@/lib/types'
import { useRoles } from '@/hooks/useRoles'

import { SettingsHero } from '@/components/settings/SettingsHero'
import { SettingsNav } from '@/components/settings/SettingsNav'
import { ALL_SECTIONS, type SettingsSection } from '@/components/settings/settingsConstants'
import { ProfileSettings } from '@/components/settings/ProfileSettings'
import { NotificationPreferences } from '@/components/settings/NotificationPreferences'
import { AISettings } from '@/components/settings/AISettings'
import { AIUsageTracker } from '@/components/settings/AIUsageTracker'
import { WebResearchSettings } from '@/components/settings/WebResearchSettings'
import { VoiceProfileSettings } from '@/components/settings/VoiceProfileSettings'
import { LinkedInSettings } from '@/components/settings/LinkedInSettings'
import { UserManagement } from '@/components/settings/UserManagement'
import { RoleManagement } from '@/components/settings/RoleManagement'
import { BrandingSettings } from '@/components/settings/BrandingSettings'
import { StrategySettings } from '@/components/settings/StrategySettings'
import { InvitationManagement } from '@/components/settings/InvitationManagement'
import { useInvitations } from '@/hooks/useInvitations'
import { useStrategySettings } from '@/hooks/useStrategySettings'

export function Settings() {
  const { user, profile, canAccessSettings, canConfigureAI, canManageUsers, canManageBranding, canManageStrategy, canViewAIMetrics, refreshProfile } = useAuth()
  const branding = useBranding()
  const { users, loading: usersLoading, updating, updateUserRole, deactivateUser, reactivateUser } = useUserManagement()
  const { roles, loading: rolesLoading, createRole, updateRole, deleteRole } = useRoles()
  const strategySettings = useStrategySettings()
  const {
    invitations,
    registrationMode,
    loading: invitationsLoading,
    loadingSettings: invSettingsLoading,
    createInvitation,
    revokeInvitation,
    resendInvitation,
    updateRegistrationMode,
  } = useInvitations()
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
  // Org-wide usage filter: admins default to all users, others to self
  const [usageProfileFilter, setUsageProfileFilter] = useState<string | null | undefined>(undefined)
  const {
    usage: usageRecords,
    summary: usageSummary,
    quota: usageQuota,
    loading: usageLoading,
    lastUpdatedAt: usageLastUpdatedAt,
    refetch: refetchUsage,
  } = useAIUsage(undefined, undefined, 5 * 60 * 1000, usageProfileFilter) // auto-refresh every 5 min
  const { tavilyUsage } = useTavilyUsage(5 * 60 * 1000)

  const canTrain = eligiblePostCount !== null && eligiblePostCount >= MIN_POSTS_FOR_ANALYSIS

  // LinkedIn API config form state
  const [liClientId, setLiClientId] = useState('')
  const [liClientSecret, setLiClientSecret] = useState('')
  const [liRedirectUri, setLiRedirectUri] = useState('')
  const [savingLinkedIn, setSavingLinkedIn] = useState(false)

  // Profile editor state
  const [profileFirstName, setProfileFirstName] = useState('')
  const [profileLastName, setProfileLastName] = useState('')
  const [profileNickname, setProfileNickname] = useState('')
  const [profileAvatarUrl, setProfileAvatarUrl] = useState<string | null>(null)
  const [savingProfile, setSavingProfile] = useState(false)
  const [profileMessage, setProfileMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [notifPrefs, setNotifPrefs] = useState<NotificationPrefs>({})

  // AI config state
  const [provider, setProvider] = useState<AIProvider>('none')
  const [apiKey, setApiKey] = useState('')
  const [model, setModel] = useState('gpt-4.1-mini')
  const [isEnabled, setIsEnabled] = useState(false)
  const [webResearchEnabled, setWebResearchEnabled] = useState(true)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)
  const [hasExistingKey, setHasExistingKey] = useState(false)
  const [costBudgetCents, setCostBudgetCents] = useState<number | null>(null)
  const [userMessage, setUserMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Branding state
  const [brandAppName, setBrandAppName] = useState('')
  const [brandTagline, setBrandTagline] = useState('')
  const [brandFooterText, setBrandFooterText] = useState('')
  const [brandLogoUrl, setBrandLogoUrl] = useState<string | null>(null)
  const [brandWelcomeHeading, setBrandWelcomeHeading] = useState('')
  const [brandWelcomeSubtitle, setBrandWelcomeSubtitle] = useState('')
  const [brandFeatureHighlights, setBrandFeatureHighlights] = useState<FeatureHighlight[]>([])
  const [brandGradientStart, setBrandGradientStart] = useState('')
  const [brandGradientEnd, setBrandGradientEnd] = useState('')
  const [brandAccentColor, setBrandAccentColor] = useState('')
  const [savingBranding, setSavingBranding] = useState(false)
  const [brandingMessage, setBrandingMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null)

  // Snapshot of loaded AI config for cancel-edit restoration
  const loadedAIConfig = useRef<{ provider: AIProvider; model: string } | null>(null)

  // Build visible sections based on permissions and AI state
  const aiActive = isEnabled && provider !== 'none'
  const visibleSections = useMemo<SettingsSection[]>(() => {
    // Non-admin users: only show Profile section
    if (!canAccessSettings) {
      return ALL_SECTIONS.filter(s => s.id === 'settings-profile')
    }

    const sections = ALL_SECTIONS.filter(s => {
      if (s.id === 'settings-usage' && !aiActive) return false
      if (s.id === 'settings-research' && !aiActive) return false
      if (s.id === 'settings-linkedin' && !canConfigureAI) return false
      if (s.id === 'settings-strategy' && !canManageStrategy) return false
      if (s.id === 'settings-branding' && !canManageBranding) return false
      if (s.id === 'settings-users' && !canManageUsers) return false
      if (s.id === 'settings-invitations' && !canManageUsers) return false
      return true
    })

    return sections.map(s => {
      if (s.id === 'settings-ai') {
        return { ...s, status: isEnabled && hasExistingKey ? 'configured' as const : null }
      }
      if (s.id === 'settings-usage') {
        return { ...s, status: usageSummary ? 'configured' as const : null }
      }
      if (s.id === 'settings-research') {
        return { ...s, status: webResearchEnabled ? 'configured' as const : null }
      }
      if (s.id === 'settings-voice') {
        return { ...s, status: voiceData ? 'configured' as const : null }
      }
      if (s.id === 'settings-linkedin') {
        if (isTeamConnected && !isTeamExpired) return { ...s, status: 'connected' as const }
        if (isTeamExpired) return { ...s, status: 'warning' as const }
        return s
      }
      return s
    })
  }, [canAccessSettings, aiActive, canConfigureAI, canManageBranding, canManageStrategy, canManageUsers, isEnabled, hasExistingKey, usageSummary, webResearchEnabled, voiceData, isTeamConnected, isTeamExpired])

  const sectionIds = useMemo(() => visibleSections.map(s => s.id), [visibleSections])
  const { activeSection, scrollToSection } = useSettingsNav(sectionIds)

  // Sync profile state
  useEffect(() => {
    if (profile) {
      setProfileFirstName(profile.first_name || '')
      setProfileLastName(profile.last_name || '')
      setProfileNickname(profile.nickname || '')
      setProfileAvatarUrl(profile.avatar_url)
      setNotifPrefs(profile.notification_prefs ?? {})
    }
  }, [profile])

  // Sync LinkedIn app config state
  useEffect(() => {
    if (linkedInAppConfig) {
      setLiClientId(linkedInAppConfig.client_id)
      setLiRedirectUri(linkedInAppConfig.redirect_uri)
    }
  }, [linkedInAppConfig])

  // Load AI config
  useEffect(() => {
    async function loadConfig() {
      if (!user?.id) return
      try {
        const config = await getAIConfig()
        if (config) {
          setProvider(config.provider)
          setModel(config.model_preference)
          setIsEnabled(config.is_enabled)
          setHasExistingKey(!!config.api_key_configured)
          setWebResearchEnabled(config.web_research_enabled ?? true)
          setCostBudgetCents(config.monthly_cost_budget_cents ?? null)
          loadedAIConfig.current = { provider: config.provider, model: config.model_preference }
        }
      } catch (error) {
        console.error('Failed to load AI config:', error)
      } finally {
        setLoading(false)
      }
    }
    loadConfig()
  }, [user?.id])

  // Sync branding state from context
  useEffect(() => {
    if (!branding.loading) {
      setBrandAppName(branding.appName)
      setBrandTagline(branding.tagline)
      setBrandFooterText(branding.footerText)
      setBrandLogoUrl(branding.logoUrl)
      setBrandWelcomeHeading(branding.welcomeHeading)
      setBrandWelcomeSubtitle(branding.welcomeSubtitle)
      setBrandFeatureHighlights(branding.featureHighlights)
      setBrandGradientStart(branding.gradientStart)
      setBrandGradientEnd(branding.gradientEnd)
      setBrandAccentColor(branding.accentColor)
    }
  }, [branding.loading, branding.appName, branding.tagline, branding.footerText, branding.logoUrl,
      branding.welcomeHeading, branding.welcomeSubtitle, branding.featureHighlights,
      branding.gradientStart, branding.gradientEnd, branding.accentColor])

  // Default to org-wide view once admin permissions are confirmed
  useEffect(() => {
    if (canViewAIMetrics) {
      setUsageProfileFilter(null)
    }
  }, [canViewAIMetrics])

  // Build profile list for the usage dropdown
  const usageProfiles = useMemo(() => {
    if (!canViewAIMetrics || !users?.length) return null
    return users.map(u => ({
      id: u.id,
      name: u.nickname || u.name,
      email: u.email,
    }))
  }, [canViewAIMetrics, users])

  // ─── Handlers ───

  const handleProfileSave = async () => {
    if (!user?.id) return
    const first = profileFirstName.trim()
    const last = profileLastName.trim()
    if (!first || !last) {
      setProfileMessage({ type: 'error', text: 'First and last name are required.' })
      return
    }
    setSavingProfile(true)
    setProfileMessage(null)
    const fullName = `${first} ${last}`
    const { error } = await supabase
      .from('profiles')
      .update({
        first_name: first,
        last_name: last,
        nickname: profileNickname.trim() || null,
        name: fullName,
      })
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
    if (newProvider === 'openai') setModel('gpt-4.1-mini')
    else if (newProvider === 'anthropic') setModel('claude-haiku-4-5-20251001')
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
        web_research_enabled: webResearchEnabled,
      })
      if (success) {
        setMessage({ type: 'success', text: 'AI configuration saved!' })
        setIsEnabled(willBeEnabled)
        if (apiKey.trim()) setHasExistingKey(true)
        setApiKey('')
        loadedAIConfig.current = { provider, model }
      } else {
        setMessage({ type: 'error', text: 'Failed to save settings. Please try again.' })
      }
    } catch {
      setMessage({ type: 'error', text: 'An error occurred while saving.' })
    } finally {
      setSaving(false)
    }
  }

  const handleCostBudgetChange = async (cents: number | null) => {
    if (!user?.id) return
    setCostBudgetCents(cents)
    await saveAIConfig(user.id, {
      provider,
      api_key_encrypted: undefined,
      model_preference: model,
      is_enabled: isEnabled,
      monthly_cost_budget_cents: cents,
    })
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
    if (liClientSecret.trim()) setLiClientSecret('')
    setSavingLinkedIn(false)
  }

  const handleLinkedInCancelEdit = () => {
    setLiClientId(linkedInAppConfig?.client_id ?? '')
    setLiClientSecret('')
    setLiRedirectUri(linkedInAppConfig?.redirect_uri ?? '')
  }

  const handleAICancelEdit = () => {
    if (loadedAIConfig.current) {
      setProvider(loadedAIConfig.current.provider)
      setModel(loadedAIConfig.current.model)
    }
    setApiKey('')
  }

  const handleWebResearchToggle = async (enabled: boolean) => {
    setWebResearchEnabled(enabled)
    if (user?.id) {
      await saveAIConfig(user.id, {
        provider,
        api_key_encrypted: undefined,
        model_preference: model,
        is_enabled: isEnabled,
        web_research_enabled: enabled,
      })
    }
  }

  const handleRoleChange = async (userId: string, newRoleId: string) => {
    setUserMessage(null)
    const result = await updateUserRole(userId, newRoleId)
    if (result.success) {
      setUserMessage({ type: 'success', text: 'User role updated successfully!' })
    } else {
      setUserMessage({ type: 'error', text: result.error || 'Failed to update user role.' })
    }
  }

  const handleDeactivateUser = async (userId: string) => {
    setUserMessage(null)
    const result = await deactivateUser(userId)
    if (result.success) {
      setUserMessage({ type: 'success', text: 'User has been deactivated.' })
    } else {
      setUserMessage({ type: 'error', text: result.error || 'Failed to deactivate user.' })
    }
  }

  const handleReactivateUser = async (userId: string) => {
    setUserMessage(null)
    const result = await reactivateUser(userId)
    if (result.success) {
      setUserMessage({ type: 'success', text: 'User has been reactivated.' })
    } else {
      setUserMessage({ type: 'error', text: result.error || 'Failed to reactivate user.' })
    }
  }

  const handleUserQuotaChange = async (profileId: string, quota: number | null, budgetCents: number | null) => {
    try {
      await saveUserQuota(profileId, quota, budgetCents)
      refetchUsage()
    } catch (err) {
      console.error('Failed to save per-user quota:', err)
    }
  }

  // ─── Branding Handlers ───

  const handleBrandingSave = async () => {
    if (!user?.id) return
    setSavingBranding(true)
    setBrandingMessage(null)
    const success = await saveBrandingConfig(user.id, {
      app_name: brandAppName.trim() || BRANDING_DEFAULTS.appName,
      tagline: brandTagline.trim() || BRANDING_DEFAULTS.tagline,
      footer_text: brandFooterText.trim(),
      logo_url: brandLogoUrl,
      welcome_heading: brandWelcomeHeading.trim() || BRANDING_DEFAULTS.welcomeHeading,
      welcome_subtitle: brandWelcomeSubtitle.trim() || BRANDING_DEFAULTS.welcomeSubtitle,
      feature_highlights: brandFeatureHighlights.length >= 2
        ? brandFeatureHighlights
        : BRANDING_DEFAULTS.featureHighlights,
      gradient_start: brandGradientStart || BRANDING_DEFAULTS.gradientStart,
      gradient_end: brandGradientEnd || BRANDING_DEFAULTS.gradientEnd,
      accent_color: brandAccentColor || BRANDING_DEFAULTS.accentColor,
    })
    setSavingBranding(false)
    if (success) {
      await branding.refresh()
      setBrandingMessage({ type: 'success', text: 'Branding updated.' })
      setTimeout(() => setBrandingMessage(null), 3000)
    } else {
      setBrandingMessage({ type: 'error', text: 'Failed to save branding.' })
    }
  }

  const handleBrandingReset = () => {
    setBrandAppName(BRANDING_DEFAULTS.appName)
    setBrandTagline(BRANDING_DEFAULTS.tagline)
    setBrandFooterText(BRANDING_DEFAULTS.footerText)
    setBrandLogoUrl(null)
    setBrandWelcomeHeading(BRANDING_DEFAULTS.welcomeHeading)
    setBrandWelcomeSubtitle(BRANDING_DEFAULTS.welcomeSubtitle)
    setBrandFeatureHighlights(BRANDING_DEFAULTS.featureHighlights)
    setBrandGradientStart(BRANDING_DEFAULTS.gradientStart)
    setBrandGradientEnd(BRANDING_DEFAULTS.gradientEnd)
    setBrandAccentColor(BRANDING_DEFAULTS.accentColor)
  }

  // ─── Loading State ───

  if (loading && canAccessSettings) {
    return (
      <PageContainer title="Settings" subtitle="Configure AI and account settings">
        <div className="flex items-center justify-center py-12">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </PageContainer>
    )
  }

  // ─── Render ───

  return (
    <PageContainer title="Settings" subtitle={canAccessSettings ? "Configure AI and account settings" : "Manage your profile"}>
      <div className="space-y-6">
        {/* Hero */}
        <SettingsHero profile={profile} />

        {/* Two-column layout */}
        <div className="flex gap-8">
          {/* Sidebar nav (desktop: visible, mobile: hidden — mobile tabs rendered separately) */}
          {visibleSections.length > 1 && (
            <SettingsNav
              sections={visibleSections}
              activeSection={activeSection}
              scrollToSection={scrollToSection}
            />
          )}

          {/* Content sections */}
          <div className="flex-1 min-w-0 space-y-8">
            {/* Profile */}
            <section id="settings-profile" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '0ms' }}>
              <ProfileSettings
                userId={user?.id ?? ''}
                avatarUrl={profileAvatarUrl}
                firstName={profileFirstName}
                lastName={profileLastName}
                nickname={profileNickname}
                onFirstNameChange={setProfileFirstName}
                onLastNameChange={setProfileLastName}
                onNicknameChange={setProfileNickname}
                onAvatarUploaded={(url) => { setProfileAvatarUrl(url); refreshProfile() }}
                email={profile?.email ?? ''}
                role={profile?.role ?? null}
                canManageUsers={canManageUsers}
                saving={savingProfile}
                canSave={
                  profileFirstName.trim() !== (profile?.first_name || '') ||
                  profileLastName.trim() !== (profile?.last_name || '') ||
                  profileNickname.trim() !== (profile?.nickname || '')
                }
                onSave={handleProfileSave}
                message={profileMessage}
              />
            </section>

            {/* Notifications */}
            {canAccessSettings && user?.id && (
              <section id="settings-notifications" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '75ms' }}>
                <NotificationPreferences
                  userId={user.id}
                  prefs={notifPrefs}
                  onUpdate={(updated) => {
                    setNotifPrefs(updated)
                    refreshProfile()
                  }}
                />
              </section>
            )}

            {/* AI Configuration */}
            {canAccessSettings && (
              <section id="settings-ai" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '150ms' }}>
                <AISettings
                  provider={provider}
                  apiKey={apiKey}
                  model={model}
                  isEnabled={isEnabled}
                  hasExistingKey={hasExistingKey}
                  canConfigureAI={canConfigureAI}
                  saving={saving}
                  message={message}
                  onProviderChange={handleProviderChange}
                  onApiKeyChange={setApiKey}
                  onModelChange={setModel}
                  onSave={handleSave}
                  onCancelEdit={handleAICancelEdit}
                />
              </section>
            )}

            {/* AI Usage & Cost */}
            {aiActive && (
              <section id="settings-usage" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '175ms' }}>
                <div className={cn(cardBase, 'p-6')}>
                  <AIUsageTracker
                    summary={usageSummary}
                    usage={usageRecords}
                    quota={usageQuota}
                    loading={usageLoading}
                    lastUpdatedAt={usageLastUpdatedAt}
                    onRefresh={refetchUsage}
                    costBudgetCents={costBudgetCents}
                    onCostBudgetChange={handleCostBudgetChange}
                    canConfigure={canConfigureAI}
                    isOrgWideCapable={canViewAIMetrics}
                    profileFilter={usageProfileFilter}
                    onProfileFilterChange={setUsageProfileFilter}
                    profiles={usageProfiles}
                    onUserQuotaChange={handleUserQuotaChange}
                  />
                </div>
              </section>
            )}

            {/* Web Research */}
            {aiActive && (
              <section id="settings-research" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '187ms' }}>
                <WebResearchSettings
                  webResearchEnabled={webResearchEnabled}
                  onWebResearchToggle={handleWebResearchToggle}
                  canConfigureAI={canConfigureAI}
                  tavilyUsage={tavilyUsage}
                />
              </section>
            )}

            {/* Voice Profile */}
            {canAccessSettings && (
              <section id="settings-voice" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '200ms' }}>
                <VoiceProfileSettings
                  voiceData={voiceData}
                  postsAnalyzed={postsAnalyzed}
                  lastTrainedAt={lastTrainedAt}
                  voiceLoading={voiceLoading}
                  voiceError={voiceError}
                  isTraining={isTraining}
                  canTrain={canTrain}
                  eligiblePostCount={eligiblePostCount}
                  minPostsForAnalysis={MIN_POSTS_FOR_ANALYSIS}
                  onRetrain={retrain}
                />
              </section>
            )}

            {/* LinkedIn */}
            {canConfigureAI && (
              <section id="settings-linkedin" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '225ms' }}>
                <LinkedInSettings
                  liClientId={liClientId}
                  liClientSecret={liClientSecret}
                  liRedirectUri={liRedirectUri}
                  hasExistingSecret={hasExistingLinkedInSecret}
                  isConfigured={isLinkedInAppConfigured}
                  savingConfig={savingLinkedIn}
                  configMessage={linkedInConfigMessage}
                  onClientIdChange={setLiClientId}
                  onClientSecretChange={setLiClientSecret}
                  onRedirectUriChange={setLiRedirectUri}
                  onSaveConfig={handleLinkedInConfigSave}
                  onCancelEdit={handleLinkedInCancelEdit}
                  isOAuthReady={isOAuthReady}
                  isTeamConnected={isTeamConnected}
                  isTeamExpired={isTeamExpired}
                  teamConnection={teamConnection}
                  linkedInLoading={linkedInLoading}
                  linkedInError={linkedInError}
                  onConnect={connectAsTeam}
                  onDisconnect={disconnectTeam}
                />
              </section>
            )}

            {/* Strategy */}
            {canManageStrategy && (
              <section id="settings-strategy" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '250ms' }}>
                <StrategySettings
                  contentPillars={strategySettings.contentPillars}
                  postTypes={strategySettings.postTypes}
                  growthLoopStages={strategySettings.growthLoopStages}
                  ctaTypes={strategySettings.ctaTypes}
                  leadMagnets={strategySettings.leadMagnets}
                  targetAudiences={strategySettings.targetAudiences}
                  categoryConfig={strategySettings.categoryConfig}
                  loading={strategySettings.loading}
                  onAddItem={strategySettings.addItem}
                  onUpdateItem={strategySettings.updateItem}
                  onArchiveItem={strategySettings.archiveItem}
                  onRestoreItem={strategySettings.restoreItem}
                  onReorderItems={strategySettings.reorderItems}
                  onUpdateCategoryVisibility={strategySettings.updateCategoryVisibility}
                />
              </section>
            )}

            {/* Branding */}
            {canManageBranding && (
              <section id="settings-branding" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '262ms' }}>
                <BrandingSettings
                  saving={savingBranding}
                  message={brandingMessage}
                  appName={brandAppName}
                  tagline={brandTagline}
                  footerText={brandFooterText}
                  logoUrl={brandLogoUrl}
                  welcomeHeading={brandWelcomeHeading}
                  welcomeSubtitle={brandWelcomeSubtitle}
                  featureHighlights={brandFeatureHighlights}
                  gradientStart={brandGradientStart}
                  gradientEnd={brandGradientEnd}
                  accentColor={brandAccentColor}
                  onAppNameChange={setBrandAppName}
                  onTaglineChange={setBrandTagline}
                  onFooterTextChange={setBrandFooterText}
                  onLogoUploaded={(url) => setBrandLogoUrl(url)}
                  onLogoRemoved={() => setBrandLogoUrl(null)}
                  onWelcomeHeadingChange={setBrandWelcomeHeading}
                  onWelcomeSubtitleChange={setBrandWelcomeSubtitle}
                  onFeatureHighlightsChange={setBrandFeatureHighlights}
                  onGradientStartChange={setBrandGradientStart}
                  onGradientEndChange={setBrandGradientEnd}
                  onAccentColorChange={setBrandAccentColor}
                  onSave={handleBrandingSave}
                  onReset={handleBrandingReset}
                  canSave={
                    brandAppName.trim() !== branding.appName ||
                    brandTagline.trim() !== branding.tagline ||
                    brandFooterText.trim() !== branding.footerText ||
                    brandLogoUrl !== branding.logoUrl ||
                    brandWelcomeHeading.trim() !== branding.welcomeHeading ||
                    brandWelcomeSubtitle.trim() !== branding.welcomeSubtitle ||
                    JSON.stringify(brandFeatureHighlights) !== JSON.stringify(branding.featureHighlights) ||
                    brandGradientStart !== branding.gradientStart ||
                    brandGradientEnd !== branding.gradientEnd ||
                    brandAccentColor !== branding.accentColor
                  }
                />
              </section>
            )}

            {/* Roles */}
            {canManageUsers && (
              <section id="settings-roles" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '275ms' }}>
                <RoleManagement
                  roles={roles}
                  rolesLoading={rolesLoading}
                  onCreateRole={createRole}
                  onUpdateRole={updateRole}
                  onDeleteRole={deleteRole}
                />
              </section>
            )}

            {/* User Management */}
            {canManageUsers && (
              <section id="settings-users" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '300ms' }}>
                <UserManagement
                  users={users}
                  roles={roles}
                  currentUserId={user?.id}
                  usersLoading={usersLoading}
                  updating={updating}
                  userMessage={userMessage}
                  onRoleChange={handleRoleChange}
                  onDeactivate={handleDeactivateUser}
                  onReactivate={handleReactivateUser}
                />
              </section>
            )}

            {/* Approved Emails */}
            {canManageUsers && (
              <section id="settings-invitations" className="scroll-mt-4 animate-fade-in" style={{ animationDelay: '325ms' }}>
                <InvitationManagement
                  invitations={invitations}
                  roles={roles}
                  registrationMode={registrationMode}
                  loading={invitationsLoading}
                  loadingSettings={invSettingsLoading}
                  onInvite={createInvitation}
                  onRevoke={revokeInvitation}
                  onResend={resendInvitation}
                  onRegistrationModeChange={updateRegistrationMode}
                />
              </section>
            )}
          </div>
        </div>
      </div>
    </PageContainer>
  )
}
