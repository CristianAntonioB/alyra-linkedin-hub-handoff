// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { cn } from '@/lib/utils'
import type { SettingsSection } from './settingsConstants'

const GROUP_LABELS: Record<string, string> = {
  personal: 'Personal',
  ai_content: 'AI & Content',
  integrations: 'Integrations',
  admin: 'Administration',
}

const GROUP_ORDER = ['personal', 'ai_content', 'integrations', 'admin'] as const

interface SettingsNavProps {
  sections: SettingsSection[]
  activeSection: string
  scrollToSection: (id: string) => void
}

export function SettingsNav({ sections, activeSection, scrollToSection }: SettingsNavProps) {
  const groups = GROUP_ORDER.filter(g => sections.some(s => s.group === g))

  return (
    <>
      {/* Desktop sidebar */}
      <nav className="hidden lg:block w-56 shrink-0 sticky top-0 self-start pt-2">
        <div className="space-y-6">
          {groups.map(group => {
            const groupSections = sections.filter(s => s.group === group)
            return (
              <div key={group}>
                <h3 className="px-3 mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
                  {GROUP_LABELS[group]}
                </h3>
                <div className="space-y-1">
                  {groupSections.map(section => (
                    <button
                      key={section.id}
                      onClick={() => scrollToSection(section.id)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-all duration-200',
                        activeSection === section.id
                          ? 'bg-primary-50 text-primary-700 shadow-sm border border-primary-100'
                          : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900 border border-transparent'
                      )}
                    >
                      <section.icon className="h-4 w-4 shrink-0" />
                      <span className="flex-1 text-left truncate">{section.label}</span>
                      {section.status === 'connected' || section.status === 'configured' ? (
                        <span className="h-2 w-2 rounded-full bg-green-500 shrink-0" />
                      ) : section.status === 'warning' ? (
                        <span className="h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                      ) : null}
                    </button>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </nav>

      {/* Mobile horizontal tabs */}
      <div className="lg:hidden sticky top-0 z-20 -mx-6 px-6 py-3 bg-white/80 backdrop-blur-xl border-b border-gray-100 mb-6">
        <div className="flex gap-2 overflow-x-auto pb-1" style={{ scrollbarWidth: 'none' }}>
          {sections.map(section => (
            <button
              key={section.id}
              onClick={() => scrollToSection(section.id)}
              className={cn(
                'flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium whitespace-nowrap transition-all duration-200',
                activeSection === section.id
                  ? 'bg-primary-100 text-primary-700'
                  : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
              )}
            >
              <section.icon className="h-3.5 w-3.5" />
              {section.label}
            </button>
          ))}
        </div>
      </div>
    </>
  )
}
