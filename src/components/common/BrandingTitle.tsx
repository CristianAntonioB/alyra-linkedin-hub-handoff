// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useEffect } from 'react'
import { useBranding } from '@/hooks/useBranding'

/** Syncs the browser tab title with the branding context */
export function BrandingTitle() {
  const { appName, tagline } = useBranding()
  useEffect(() => {
    document.title = `${appName} ${tagline}`
  }, [appName, tagline])
  return null
}
