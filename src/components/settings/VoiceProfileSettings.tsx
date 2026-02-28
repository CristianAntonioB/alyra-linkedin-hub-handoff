// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Mic, AlertCircle, Loader2, RefreshCw } from 'lucide-react'
import { cn, cardBase, formatDate } from '@/lib/utils'
import type { VoiceProfileData } from '@/lib/types'

interface VoiceProfileSettingsProps {
  voiceData: VoiceProfileData | null
  postsAnalyzed: number
  lastTrainedAt: string | null
  voiceLoading: boolean
  voiceError: string | null
  isTraining: boolean
  canTrain: boolean
  eligiblePostCount: number | null
  minPostsForAnalysis: number
  onRetrain: () => void
}

export function VoiceProfileSettings({
  voiceData, postsAnalyzed, lastTrainedAt, voiceLoading, voiceError,
  isTraining, canTrain, eligiblePostCount, minPostsForAnalysis, onRetrain,
}: VoiceProfileSettingsProps) {
  return (
    <div className={cn(cardBase, 'p-6')}>
      <div className="flex items-center gap-3 mb-6">
        <div className="h-10 w-1 rounded-full bg-gradient-to-b from-amber-400 to-amber-600" />
        <div className="p-2 bg-amber-50 rounded-lg">
          <Mic className="h-5 w-5 text-amber-600" />
        </div>
        <div>
          <h2 className="text-lg font-semibold text-gray-900">Voice Profile</h2>
          <p className="text-sm text-gray-500">Train AI to write in your unique voice and style</p>
        </div>
      </div>

      {voiceLoading ? (
        <div className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
        </div>
      ) : voiceData ? (
        <div className="space-y-4">
          {/* Voice summary */}
          <div className="p-4 bg-amber-50 border border-amber-200 rounded-xl">
            <p className="text-sm text-amber-900 font-medium mb-1">Your Writing Voice</p>
            <p className="text-sm text-amber-800">{voiceData.summary}</p>
          </div>

          {/* Voice traits */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {voiceData.tone && voiceData.tone.length > 0 && (
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs font-medium text-gray-500 mb-2">Tone</p>
                <div className="flex flex-wrap gap-1.5">
                  {voiceData.tone.map((t: string) => (
                    <span key={t} className="px-2.5 py-1 text-xs bg-amber-50 border border-amber-200 rounded-full text-amber-700 font-medium">
                      {t}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {voiceData.sentence_style && (
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs font-medium text-gray-500 mb-2">Sentence Style</p>
                <p className="text-sm text-gray-700">
                  {voiceData.sentence_style.avg_length} length, {voiceData.sentence_style.variety} variety
                  {voiceData.sentence_style.uses_fragments ? ', uses fragments' : ''}
                </p>
              </div>
            )}
            {voiceData.hook_style && (
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs font-medium text-gray-500 mb-2">Hook Style</p>
                <p className="text-sm text-gray-700">{voiceData.hook_style}</p>
              </div>
            )}
            {voiceData.cta_style && (
              <div className="p-3 bg-gray-50 rounded-xl">
                <p className="text-xs font-medium text-gray-500 mb-2">CTA Style</p>
                <p className="text-sm text-gray-700">{voiceData.cta_style}</p>
              </div>
            )}
          </div>

          {/* Stats */}
          <div className="flex items-center gap-4 p-3 rounded-xl bg-gray-50 border border-gray-100 text-sm">
            <div className="flex items-center gap-2">
              <span className="text-gray-500">Posts analyzed:</span>
              <span className="font-medium text-gray-700">{postsAnalyzed}</span>
            </div>
            {lastTrainedAt && (
              <>
                <div className="h-4 w-px bg-gray-200" />
                <div className="flex items-center gap-2">
                  <span className="text-gray-500">Last trained:</span>
                  <span className="font-medium text-gray-700">{formatDate(lastTrainedAt)}</span>
                </div>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="text-center py-6">
          <p className="text-sm text-gray-500 mb-2">
            No voice profile yet. Train one from your published posts so AI-generated content matches your unique writing style.
          </p>
          {eligiblePostCount !== null && (
            <p className={`text-sm ${canTrain ? 'text-green-600' : 'text-amber-600'}`}>
              {eligiblePostCount} of {minPostsForAnalysis} required posts with content available for analysis.
            </p>
          )}
        </div>
      )}

      {voiceError && (
        <div className="flex items-center gap-2 p-3 rounded-xl mt-4 bg-red-50 text-red-700 text-sm">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {voiceError}
        </div>
      )}

      <button
        onClick={onRetrain}
        disabled={isTraining || !canTrain}
        className="mt-4 inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-amber-500 text-white rounded-xl text-sm font-medium hover:bg-amber-600 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isTraining ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Analyzing your posts...
          </>
        ) : (
          <>
            <RefreshCw className="h-4 w-4" />
            {voiceData ? 'Retrain Voice Profile' : 'Train Voice Profile'}
          </>
        )}
      </button>
    </div>
  )
}
