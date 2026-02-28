// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback, type ReactNode } from 'react'
import { getBrandingConfig } from '@/services/brandingService'
import { BRANDING_DEFAULTS, BrandingContext } from './brandingTypes'
import type { FeatureHighlight } from '@/lib/types'

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [appName, setAppName] = useState(BRANDING_DEFAULTS.appName)
  const [tagline, setTagline] = useState(BRANDING_DEFAULTS.tagline)
  const [footerText, setFooterText] = useState(BRANDING_DEFAULTS.footerText)
  const [logoUrl, setLogoUrl] = useState<string | null>(BRANDING_DEFAULTS.logoUrl)
  const [welcomeHeading, setWelcomeHeading] = useState(BRANDING_DEFAULTS.welcomeHeading)
  const [welcomeSubtitle, setWelcomeSubtitle] = useState(BRANDING_DEFAULTS.welcomeSubtitle)
  const [featureHighlights, setFeatureHighlights] = useState<FeatureHighlight[]>(BRANDING_DEFAULTS.featureHighlights)
  const [gradientStart, setGradientStart] = useState(BRANDING_DEFAULTS.gradientStart)
  const [gradientEnd, setGradientEnd] = useState(BRANDING_DEFAULTS.gradientEnd)
  const [accentColor, setAccentColor] = useState(BRANDING_DEFAULTS.accentColor)
  const [loading, setLoading] = useState(true)

  const fetchBranding = useCallback(async () => {
    try {
      const config = await getBrandingConfig()
      if (config) {
        setAppName(config.app_name || BRANDING_DEFAULTS.appName)
        setTagline(config.tagline || BRANDING_DEFAULTS.tagline)
        setFooterText(config.footer_text)
        setLogoUrl(config.logo_url)
        setWelcomeHeading(config.welcome_heading || BRANDING_DEFAULTS.welcomeHeading)
        setWelcomeSubtitle(config.welcome_subtitle || BRANDING_DEFAULTS.welcomeSubtitle)
        setFeatureHighlights(
          Array.isArray(config.feature_highlights) && config.feature_highlights.length >= 2
            ? config.feature_highlights
            : BRANDING_DEFAULTS.featureHighlights
        )
        setGradientStart(config.gradient_start || BRANDING_DEFAULTS.gradientStart)
        setGradientEnd(config.gradient_end || BRANDING_DEFAULTS.gradientEnd)
        setAccentColor(config.accent_color || BRANDING_DEFAULTS.accentColor)
      }
    } catch (err) {
      console.error('Failed to load branding:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchBranding()
  }, [fetchBranding])

  const refresh = useCallback(async () => {
    await fetchBranding()
  }, [fetchBranding])

  return (
    <BrandingContext.Provider value={{
      appName, tagline, footerText, logoUrl,
      welcomeHeading, welcomeSubtitle, featureHighlights,
      gradientStart, gradientEnd, accentColor,
      loading, refresh,
    }}>
      {children}
    </BrandingContext.Provider>
  )
}
