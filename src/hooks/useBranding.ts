import { useContext } from 'react'
import { BrandingContext } from '@/contexts/brandingTypes'

export function useBranding() {
  return useContext(BrandingContext)
}
