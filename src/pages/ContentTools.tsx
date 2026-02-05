/**
 * Content Tools Page (Phase 5)
 *
 * Hub for AI content generation tools including hook library and prompt builder.
 */

import { useState } from 'react'
import { Sparkles, BookOpen, Wand2 } from 'lucide-react'
import { PageContainer } from '@/components/layout/PageContainer'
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
      <div className="mb-6">
        <AIFeatureCard />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6">
        {tabs.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-colors ${
              activeTab === tab.id
                ? 'bg-primary text-white'
                : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
            }`}
          >
            <tab.icon className="h-4 w-4" />
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="bg-white rounded-xl border border-gray-100 shadow-card p-6">
        {activeTab === 'hooks' && (
          <>
            <div className="flex items-center gap-2 mb-4">
              <BookOpen className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Hook Library</h2>
            </div>
            <p className="text-sm text-gray-500 mb-6">
              Browse proven hook templates organized by category. Click &ldquo;Use&rdquo; to copy to your
              post or &ldquo;Copy&rdquo; to save to clipboard.
            </p>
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
            <div className="flex items-center gap-2 mb-4">
              <Wand2 className="h-5 w-5 text-primary" />
              <h2 className="text-lg font-semibold text-gray-900">Prompt Builder</h2>
            </div>
            <p className="text-sm text-gray-500 mb-6">
              Build prompts from templates by filling in variables. Copy the prompt to use with
              external AI tools, or use the built-in generation when configured.
            </p>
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
