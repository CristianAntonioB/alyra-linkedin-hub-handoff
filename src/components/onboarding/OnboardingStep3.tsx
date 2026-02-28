// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useEffect, useState } from 'react'
import { CheckCircle2, ArrowRight } from 'lucide-react'

interface OnboardingStep3Props {
  displayName: string
  avatarUrl: string | null
  onFinish: () => void
  saving: boolean
}

export function OnboardingStep3({
  displayName,
  avatarUrl,
  onFinish,
  saving,
}: OnboardingStep3Props) {
  const [showCheck, setShowCheck] = useState(false)
  const [showContent, setShowContent] = useState(false)

  // Staggered animation
  useEffect(() => {
    const t1 = setTimeout(() => setShowCheck(true), 200)
    const t2 = setTimeout(() => setShowContent(true), 600)
    return () => {
      clearTimeout(t1)
      clearTimeout(t2)
    }
  }, [])

  const initials = displayName
    .split(' ')
    .map((p) => p[0])
    .join('')
    .toUpperCase()
    .substring(0, 2)

  return (
    <div className="w-full max-w-md mx-auto space-y-8 text-center">
      {/* Animated check */}
      <div
        className={`flex justify-center transition-all duration-500 ${
          showCheck ? 'opacity-100 scale-100' : 'opacity-0 scale-75'
        }`}
      >
        <div className="relative">
          {/* Celebration ring */}
          <div className="absolute inset-0 -m-3 rounded-full bg-green-100 animate-ping opacity-20" />
          <CheckCircle2 className="h-20 w-20 text-green-500" strokeWidth={1.5} />
        </div>
      </div>

      {/* Content */}
      <div
        className={`space-y-4 transition-all duration-500 ${
          showContent ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
        }`}
      >
        <h1 className="text-3xl font-bold text-gray-900">You're all set!</h1>
        <p className="text-gray-500">
          Welcome, <span className="font-semibold text-gray-900">{displayName}</span>!
        </p>

        {/* Avatar preview */}
        <div className="flex justify-center py-2">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={displayName}
              className="h-20 w-20 rounded-full object-cover ring-4 ring-primary-100"
            />
          ) : (
            <div className="h-20 w-20 rounded-full bg-primary-100 text-primary-700 flex items-center justify-center text-2xl font-semibold ring-4 ring-primary-50">
              {initials}
            </div>
          )}
        </div>

        <p className="text-sm text-gray-400">
          Your profile is ready. Let's start creating great content.
        </p>

        <button
          type="button"
          onClick={onFinish}
          disabled={saving}
          className="w-full flex items-center justify-center gap-2 py-3 px-6 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {saving ? 'Setting up...' : 'Go to Dashboard'}
          {!saving && <ArrowRight className="h-4 w-4" />}
        </button>
      </div>
    </div>
  )
}
