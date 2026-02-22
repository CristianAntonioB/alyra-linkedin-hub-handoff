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
