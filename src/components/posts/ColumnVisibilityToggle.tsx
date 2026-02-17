import { useState, useRef, useCallback } from 'react'
import { SlidersHorizontal } from 'lucide-react'
import { useClickOutside } from '@/hooks/useClickOutside'
import { saveColumnVisibility } from '@/lib/columnVisibility'
import type { ColumnKey, ColumnVisibility } from '@/lib/columnVisibility'

const COLUMN_LABELS: Record<ColumnKey, string> = {
  hook: 'Hook',
  pillar: 'Pillar',
  stage: 'Stage',
  owner: 'Owner',
  engagement: 'Engagement',
}

const COLUMN_ORDER: ColumnKey[] = ['hook', 'pillar', 'stage', 'owner', 'engagement']

interface ColumnVisibilityToggleProps {
  visibility: ColumnVisibility
  onChange: (visibility: ColumnVisibility) => void
}

export function ColumnVisibilityToggle({ visibility, onChange }: ColumnVisibilityToggleProps) {
  const [isOpen, setIsOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const close = useCallback(() => setIsOpen(false), [])
  useClickOutside(ref, close)

  const hiddenCount = COLUMN_ORDER.filter((k) => !visibility[k]).length

  const handleToggle = (key: ColumnKey) => {
    const next = { ...visibility, [key]: !visibility[key] }
    onChange(next)
    saveColumnVisibility(next)
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center gap-2 text-sm font-medium text-gray-700 hover:text-gray-900"
      >
        <SlidersHorizontal className="h-4 w-4" />
        Columns
        {hiddenCount > 0 && (
          <span className="ml-0.5 px-1.5 py-0.5 text-xs bg-gray-100 text-gray-600 rounded-full">
            {COLUMN_ORDER.length - hiddenCount}/{COLUMN_ORDER.length}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute left-0 top-full mt-1 z-30 w-48 bg-white rounded-lg shadow-lg border border-gray-200 py-1">
          <p className="px-3 py-1.5 text-[10px] font-medium text-gray-400 uppercase tracking-wider">
            Toggle columns
          </p>
          {COLUMN_ORDER.map((key) => (
            <label
              key={key}
              className="flex items-center gap-2.5 px-3 py-1.5 text-sm text-gray-700 hover:bg-gray-50 cursor-pointer"
            >
              <input
                type="checkbox"
                checked={visibility[key]}
                onChange={() => handleToggle(key)}
                className="h-3.5 w-3.5 rounded border-gray-300 text-primary-600 focus:ring-primary-500"
              />
              {COLUMN_LABELS[key]}
            </label>
          ))}
        </div>
      )}
    </div>
  )
}
