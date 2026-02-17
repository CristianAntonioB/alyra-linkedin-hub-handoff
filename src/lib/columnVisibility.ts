export type ColumnKey = 'hook' | 'pillar' | 'stage' | 'owner' | 'engagement'

export type ColumnVisibility = Record<ColumnKey, boolean>

export const DEFAULT_COLUMN_VISIBILITY: ColumnVisibility = {
  hook: true,
  pillar: true,
  stage: true,
  owner: true,
  engagement: true,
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
