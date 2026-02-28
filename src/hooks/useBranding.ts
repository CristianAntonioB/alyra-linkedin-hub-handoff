// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useContext } from 'react'
import { BrandingContext } from '@/contexts/brandingTypes'

export function useBranding() {
  return useContext(BrandingContext)
}
