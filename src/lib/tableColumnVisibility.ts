// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

export type ColumnKey = 'hook' | 'pillar' | 'stage' | 'owner'

export type ColumnVisibility = Record<ColumnKey, boolean>

export const DEFAULT_COLUMN_VISIBILITY: ColumnVisibility = {
  hook: true,
  pillar: true,
  stage: true,
  owner: true,
}

const STORAGE_KEY = 'calendar.columns'

export function loadColumnVisibility(): ColumnVisibility {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    if (stored) {
      const parsed = JSON.parse(stored) as Partial<ColumnVisibility>
      return { ...DEFAULT_COLUMN_VISIBILITY, ...parsed }
    }
  } catch {
    // ignore
  }
  return { ...DEFAULT_COLUMN_VISIBILITY }
}

export function saveColumnVisibility(visibility: ColumnVisibility) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(visibility))
}
