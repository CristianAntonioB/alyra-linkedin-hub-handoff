import { useState, useEffect, useCallback, type ReactNode } from 'react'
import { getBrandingConfig } from '@/services/brandingService'
import { BRANDING_DEFAULTS, BrandingContext } from './brandingTypes'

export function BrandingProvider({ children }: { children: ReactNode }) {
  const [appName, setAppName] = useState(BRANDING_DEFAULTS.appName)
  const [tagline, setTagline] = useState(BRANDING_DEFAULTS.tagline)
  const [footerText, setFooterText] = useState(BRANDING_DEFAULTS.footerText)
  const [logoUrl, setLogoUrl] = useState<string | null>(BRANDING_DEFAULTS.logoUrl)
  const [loading, setLoading] = useState(true)

  const fetchBranding = useCallback(async () => {
    try {
      const config = await getBrandingConfig()
      if (config) {
        setAppName(config.app_name)
        setTagline(config.tagline)
        setFooterText(config.footer_text)
        setLogoUrl(config.logo_url)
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
    <BrandingContext.Provider value={{ appName, tagline, footerText, logoUrl, loading, refresh }}>
      {children}
    </BrandingContext.Provider>
  )
}
