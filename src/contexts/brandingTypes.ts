// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { createContext } from 'react'
import type { FeatureHighlight } from '@/lib/types'

/** The 4 default feature highlights matching the original login page cards */
export const DEFAULT_FEATURE_HIGHLIGHTS: FeatureHighlight[] = [
  { icon: 'Calendar', title: 'Plan & Schedule', description: 'Organize your LinkedIn content calendar effortlessly' },
  { icon: 'Users', title: 'Team Collaboration', description: 'Work together seamlessly with your content team' },
  { icon: 'TrendingUp', title: 'Track Performance', description: 'Monitor engagement and optimize your reach' },
  { icon: 'Shield', title: 'Approval Workflows', description: 'Secure review process before publishing' },
]

/** Hardcoded defaults — used when no branding_config row exists */
export const BRANDING_DEFAULTS = {
  appName: 'Alyra',
  tagline: 'LinkedIn Content Hub',
  footerText: 'Alyra Ventures LinkedIn Operating System',
  logoUrl: null as string | null,
  welcomeHeading: 'Welcome back',
  welcomeSubtitle: 'Sign in to your account to continue',
  featureHighlights: DEFAULT_FEATURE_HIGHLIGHTS,
  gradientStart: '#2563eb',
  gradientEnd: '#7c3aed',
  accentColor: '#3b82f6',
}

export interface BrandingContextType {
  appName: string
  tagline: string
  footerText: string
  logoUrl: string | null
  welcomeHeading: string
  welcomeSubtitle: string
  featureHighlights: FeatureHighlight[]
  gradientStart: string
  gradientEnd: string
  accentColor: string
  loading: boolean
  /** Re-fetch branding from DB (call after saving in Settings) */
  refresh: () => Promise<void>
}

export const BrandingContext = createContext<BrandingContextType>({
  ...BRANDING_DEFAULTS,
  loading: true,
  refresh: async () => {},
})
