import { createContext } from 'react'

/** Hardcoded defaults — used when no branding_config row exists */
export const BRANDING_DEFAULTS = {
  appName: 'Alyra',
  tagline: 'LinkedIn Content Hub',
  footerText: 'Alyra Ventures LinkedIn Operating System',
  logoUrl: null as string | null,
}

export interface BrandingContextType {
  appName: string
  tagline: string
  footerText: string
  logoUrl: string | null
  loading: boolean
  /** Re-fetch branding from DB (call after saving in Settings) */
  refresh: () => Promise<void>
}

export const BrandingContext = createContext<BrandingContextType>({
  ...BRANDING_DEFAULTS,
  loading: true,
  refresh: async () => {},
})
