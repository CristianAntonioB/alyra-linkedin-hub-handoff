// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Table2, CalendarDays, CalendarRange, Calendar, List, Kanban } from 'lucide-react'

export type CalendarView = 'table' | 'month' | 'week' | 'day' | 'agenda' | 'kanban'

interface CalendarViewToggleProps {
  view: CalendarView
  onViewChange: (view: CalendarView) => void
}

const views: { id: CalendarView; label: string; icon: typeof Table2 }[] = [
  { id: 'table', label: 'Table', icon: Table2 },
  { id: 'kanban', label: 'Kanban', icon: Kanban },
  { id: 'month', label: 'Month', icon: CalendarDays },
  { id: 'week', label: 'Week', icon: CalendarRange },
  { id: 'day', label: 'Day', icon: Calendar },
  { id: 'agenda', label: 'Agenda', icon: List },
]

export function CalendarViewToggle({ view, onViewChange }: CalendarViewToggleProps) {
  return (
    <div className="inline-flex items-center bg-gray-100 rounded-xl p-1">
      {views.map(({ id, label, icon: Icon }) => (
        <button
          key={id}
          onClick={() => onViewChange(id)}
          className={`
            inline-flex items-center gap-1.5 px-3 py-1.5 text-sm font-medium rounded-lg transition-all duration-200
            ${view === id
              ? 'bg-white text-primary-600 shadow-sm'
              : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
            }
          `}
        >
          <Icon className="h-4 w-4" />
          <span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  )
}
