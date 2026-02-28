// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Content Tools Page (Phase 5)
 *
 * Hub for AI content generation tools including hook library and prompt builder.
 */

import { useState } from 'react'
import { BookOpen, Wand2 } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
import { cn, cardBase } from '@/lib/utils'
import { HookLibrary, PromptBuilder, AIFeatureCard } from '@/components/content'

type ActiveTab = 'hooks' | 'prompts'

export function ContentTools() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('hooks')

  const tabs = [
    { id: 'hooks' as const, label: 'Hook Library', icon: BookOpen },
    { id: 'prompts' as const, label: 'Prompt Builder', icon: Wand2 },
  ]

  return (
    <PageContainer
      title="Content Tools"
      subtitle="AI-powered tools for creating engaging LinkedIn content"
    >
      {/* AI Status Card */}
      <div className="mb-6 animate-fade-in">
        <AIFeatureCard />
      </div>

      {/* Tabs */}
      <div className="inline-flex gap-1 p-1 rounded-xl bg-white/70 backdrop-blur-sm border border-white/60 shadow-card mb-6 animate-fade-in" style={{ animationDelay: '75ms' }}>
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={cn(
              'flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium text-sm transition-all duration-200',
              activeTab === tab.id
                ? 'bg-gradient-brand text-white shadow-glow-brand'
                : 'text-gray-500 hover:text-gray-900 hover:bg-gray-100/80'
            )}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className={cn(cardBase, 'p-6 animate-fade-in')} style={{ animationDelay: '150ms' }}>
        {activeTab === 'hooks' && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="rounded-lg p-2 bg-gradient-to-br from-primary-500 to-primary-700 shadow-sm">
                <BookOpen className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Hook Library</h2>
                <p className="text-sm text-gray-500">
                  Browse proven hook templates organized by category. Click &ldquo;Use&rdquo; to copy to your
                  post or &ldquo;Copy&rdquo; to save to clipboard.
                </p>
              </div>
            </div>
            <HookLibrary
              onSelect={hook => {
                // Copy to clipboard and show toast
                navigator.clipboard.writeText(hook)
              }}
            />
          </>
        )}

        {activeTab === 'prompts' && (
          <>
            <div className="flex items-center gap-3 mb-6">
              <div className="rounded-lg p-2 bg-gradient-to-br from-purple-500 to-indigo-600 shadow-sm">
                <Wand2 className="h-5 w-5 text-white" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-gray-900">Prompt Builder</h2>
                <p className="text-sm text-gray-500">
                  Build prompts from templates by filling in variables. Copy the prompt to use with
                  external AI tools, or use the built-in generation when configured.
                </p>
              </div>
            </div>
            <PromptBuilder
              onGenerate={prompt => {
                // Future: Trigger AI generation
                console.log('Generate with prompt:', prompt)
              }}
            />
          </>
        )}
      </div>
    </PageContainer>
  )
}
