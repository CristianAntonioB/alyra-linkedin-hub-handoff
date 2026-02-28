// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { ArrowRight } from 'lucide-react'
import { AvatarUpload } from '@/components/common/AvatarUpload'

interface OnboardingStep2Props {
  userId: string
  avatarUrl: string | null
  displayName: string
  onAvatarUploaded: (url: string) => void
  onContinue: () => void
  onSkip: () => void
}

export function OnboardingStep2({
  userId,
  avatarUrl,
  displayName,
  onAvatarUploaded,
  onContinue,
  onSkip,
}: OnboardingStep2Props) {
  return (
    <div className="w-full max-w-md mx-auto space-y-6 text-center">
      <div>
        <h1 className="text-3xl font-bold text-gray-900">Add a profile photo</h1>
        <p className="text-gray-500 mt-2">
          Help your team recognize you. You can always change this later.
        </p>
      </div>

      <div className="flex justify-center py-4">
        <AvatarUpload
          userId={userId}
          currentUrl={avatarUrl}
          name={displayName}
          size="xl"
          onUploaded={onAvatarUploaded}
        />
      </div>

      <p className="text-xs text-gray-400">Click the circle to upload a photo (JPEG, PNG, or WebP, max 5 MB)</p>

      <div className="space-y-3">
        <button
          type="button"
          onClick={onContinue}
          className="w-full flex items-center justify-center gap-2 py-3 px-6 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors"
        >
          Continue
          <ArrowRight className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onSkip}
          className="w-full py-2.5 text-sm text-gray-500 hover:text-gray-700 transition-colors"
        >
          Skip for now
        </button>
      </div>
    </div>
  )
}
