// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * AI Feature Card Component (Phase 5 + Phase 22 Quota Meter)
 *
 * Shows a graceful "not configured" state for AI features.
 * Phase 22: Shows quota usage meter when AI is configured.
 */

import { Sparkles, Settings } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAIConfig } from '@/hooks/useAI'
import { useAIUsage } from '@/hooks/useAIUsage'
import { AIQuotaMeter } from './AIQuotaMeter'

interface AIFeatureCardProps {
  title?: string
  description?: string
  children?: React.ReactNode
}

export function AIFeatureCard({
  title = 'AI Content Generation',
  description = 'AI-powered content generation is not yet configured. An admin can enable this in Settings.',
  children,
}: AIFeatureCardProps) {
  const { isConfigured, loading } = useAIConfig()
  const { quota } = useAIUsage()

  if (loading) {
    return (
      <div className="p-6 bg-gray-50 rounded-xl border border-gray-100 animate-pulse">
        <div className="flex items-start gap-4">
          <div className="rounded-full bg-gray-200 p-3">
            <div className="h-6 w-6" />
          </div>
          <div className="flex-1 space-y-2">
            <div className="h-5 bg-gray-200 rounded w-1/3" />
            <div className="h-4 bg-gray-200 rounded w-2/3" />
          </div>
        </div>
      </div>
    )
  }

  if (!isConfigured) {
    return (
      <div className="p-6 bg-gray-50 rounded-xl border border-gray-100">
        <div className="flex items-start gap-4">
          <div className="rounded-full bg-gray-200 p-3">
            <Sparkles className="h-6 w-6 text-gray-500" />
          </div>
          <div className="flex-1">
            <h3 className="font-medium text-gray-700">{title}</h3>
            <p className="mt-1 text-sm text-gray-500">{description}</p>
            <p className="mt-2 text-xs text-gray-400">
              You can still browse the hook library and use prompts manually.
            </p>
            <Link
              to="/settings"
              className="inline-flex items-center gap-1.5 mt-3 text-sm text-primary hover:text-primary/80"
            >
              <Settings className="h-4 w-4" />
              Go to Settings
            </Link>
          </div>
        </div>
      </div>
    )
  }

  // AI is configured - render children or success state
  return (
    <div className="space-y-3">
      {quota && <AIQuotaMeter quota={quota} />}
      {children ? (
        <>{children}</>
      ) : (
        <div className="p-6 bg-green-50 rounded-xl border border-green-100">
          <div className="flex items-start gap-4">
            <div className="rounded-full bg-green-100 p-3">
              <Sparkles className="h-6 w-6 text-green-600" />
            </div>
            <div className="flex-1">
              <h3 className="font-medium text-green-700">{title}</h3>
              <p className="mt-1 text-sm text-green-600">
                AI content generation is configured and ready to use.
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
