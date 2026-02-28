// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useMemo, useEffect } from 'react'
import { useBlocker } from 'react-router-dom'

function areValuesEqual(a: unknown, b: unknown): boolean {
  const normalize = (v: unknown) =>
    v === null || v === undefined || v === '' ? null : v
  const na = normalize(a)
  const nb = normalize(b)
  if (na === null && nb === null) return true
  if (na === null || nb === null) return false
  return String(na) === String(nb)
}

interface UseUnsavedChangesOptions {
  formData: Record<string, unknown>
  initialData: Record<string, unknown>
  enabled?: boolean
}

export function useUnsavedChanges({
  formData,
  initialData,
  enabled = true,
}: UseUnsavedChangesOptions) {
  const isDirty = useMemo(
    () =>
      Object.keys(formData).some(
        (key) => !areValuesEqual(formData[key], initialData[key])
      ),
    [formData, initialData]
  )

  const shouldBlock = isDirty && enabled

  const blocker = useBlocker(shouldBlock)

  useEffect(() => {
    if (!shouldBlock) return
    const handler = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [shouldBlock])

  const confirmNavigation = () => {
    if (blocker.state === 'blocked') blocker.proceed?.()
  }

  const cancelNavigation = () => {
    if (blocker.state === 'blocked') blocker.reset?.()
  }

  return { isDirty, blocker, confirmNavigation, cancelNavigation }
}
