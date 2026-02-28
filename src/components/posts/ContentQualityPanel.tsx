// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { cn } from '@/lib/utils'
import { AlertTriangle, Info, CheckCircle2 } from 'lucide-react'
import type { ContentQualityScore, ContentQualityIssue } from '@/lib/types'

interface ContentQualityPanelProps {
  score: ContentQualityScore
}

const SUB_SCORES: { key: keyof Pick<ContentQualityScore, 'hookStrength' | 'structure' | 'readability' | 'originality' | 'formatting' | 'lengthOptimality' | 'ctaClarity' | 'hashtagQuality'>; label: string }[] = [
  { key: 'hookStrength', label: 'Hook Strength' },
  { key: 'structure', label: 'Structure' },
  { key: 'readability', label: 'Readability' },
  { key: 'originality', label: 'Originality' },
  { key: 'formatting', label: 'Formatting' },
  { key: 'lengthOptimality', label: 'Length' },
  { key: 'ctaClarity', label: 'CTA Clarity' },
  { key: 'hashtagQuality', label: 'Hashtags' },
]

function getScoreColor(score: number): string {
  if (score >= 0.7) return 'text-green-600'
  if (score >= 0.4) return 'text-amber-600'
  return 'text-red-500'
}

function getBarColor(score: number): string {
  if (score >= 0.7) return 'bg-green-500'
  if (score >= 0.4) return 'bg-amber-500'
  return 'bg-red-400'
}

function getCircleColor(score: number): string {
  if (score >= 0.7) return 'stroke-green-500'
  if (score >= 0.4) return 'stroke-amber-500'
  return 'stroke-red-400'
}

const ISSUE_ICONS: Record<ContentQualityIssue['type'], typeof Info> = {
  warning: AlertTriangle,
  info: Info,
  success: CheckCircle2,
}

const ISSUE_STYLES: Record<ContentQualityIssue['type'], string> = {
  warning: 'text-amber-600',
  info: 'text-blue-500',
  success: 'text-green-500',
}

export function ContentQualityPanel({ score }: ContentQualityPanelProps) {
  const overallPercent = Math.round(score.overall * 100)
  const circumference = 2 * Math.PI * 36
  const strokeOffset = circumference - (score.overall * circumference)

  return (
    <div className="bg-gray-50 rounded-xl p-4 sticky top-4">
      {/* Overall Score */}
      <div className="flex items-center gap-4 mb-4">
        <div className="relative h-20 w-20 flex-shrink-0">
          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 80 80">
            <circle cx="40" cy="40" r="36" fill="none" stroke="#e5e7eb" strokeWidth="6" />
            <circle
              cx="40"
              cy="40"
              r="36"
              fill="none"
              className={getCircleColor(score.overall)}
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={strokeOffset}
              style={{ transition: 'stroke-dashoffset 0.5s ease' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={cn('text-lg font-bold', getScoreColor(score.overall))}>
              {overallPercent}
            </span>
          </div>
        </div>
        <div>
          <h4 className="text-sm font-medium text-gray-900">Content Quality</h4>
          <p className="text-xs text-gray-500 mt-0.5">
            {score.wordCount} words · {score.readTimeMinutes} min read
          </p>
        </div>
      </div>

      {/* Sub-scores */}
      <div className="space-y-3 mb-4">
        {SUB_SCORES.map(({ key, label }) => {
          const value = score[key] as number
          return (
            <div key={key}>
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs font-medium text-gray-600">{label}</span>
                <span className={cn('text-xs font-medium', getScoreColor(value))}>
                  {Math.round(value * 100)}%
                </span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-gray-200">
                <div
                  className={cn('h-1.5 rounded-full transition-all duration-300', getBarColor(value))}
                  style={{ width: `${value * 100}%` }}
                />
              </div>
            </div>
          )
        })}
      </div>

      {/* Issues */}
      {score.issues.length > 0 && (
        <div className="mb-4">
          <p className="text-xs font-medium text-gray-500 mb-2">Feedback</p>
          <div className="space-y-1.5">
            {score.issues.map((issue, i) => {
              const IssueIcon = ISSUE_ICONS[issue.type]
              return (
                <div key={i} className="flex items-start gap-2">
                  <IssueIcon className={cn('h-3.5 w-3.5 mt-0.5 flex-shrink-0', ISSUE_STYLES[issue.type])} />
                  <span className="text-xs text-gray-600">{issue.message}</span>
                </div>
              )
            })}
          </div>
        </div>
      )}

      {/* Suggestions */}
      {score.suggestions.length > 0 && (
        <div className="pt-3 border-t border-gray-200">
          <p className="text-xs font-medium text-gray-500 mb-2">Suggestions</p>
          <ul className="space-y-1.5">
            {score.suggestions.map((suggestion, i) => (
              <li key={i} className="text-xs text-gray-600 flex items-start gap-1.5">
                <span className="text-gray-400 mt-0.5">·</span>
                {suggestion}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}
