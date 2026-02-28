// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState } from 'react'
import { ArrowRight } from 'lucide-react'
import { useBranding } from '@/hooks/useBranding'

interface OnboardingStep1Props {
  firstName: string
  lastName: string
  nickname: string
  onFirstNameChange: (value: string) => void
  onLastNameChange: (value: string) => void
  onNicknameChange: (value: string) => void
  onContinue: () => void
}

export function OnboardingStep1({
  firstName,
  lastName,
  nickname,
  onFirstNameChange,
  onLastNameChange,
  onNicknameChange,
  onContinue,
}: OnboardingStep1Props) {
  const { appName } = useBranding()
  const [touched, setTouched] = useState({ firstName: false, lastName: false })

  const canContinue = firstName.trim().length > 0 && lastName.trim().length > 0

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (canContinue) onContinue()
  }

  return (
    <form onSubmit={handleSubmit} className="w-full max-w-md mx-auto space-y-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold text-gray-900">Welcome to {appName}!</h1>
        <p className="text-gray-500 mt-2">Let's set up your profile to get started.</p>
      </div>

      <div className="space-y-4">
        <div>
          <label htmlFor="onb-first-name" className="block text-sm font-medium text-gray-700 mb-1.5">
            First name <span className="text-red-400">*</span>
          </label>
          <input
            id="onb-first-name"
            type="text"
            value={firstName}
            onChange={(e) => onFirstNameChange(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, firstName: true }))}
            placeholder="Your first name"
            autoFocus
            className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all duration-200 placeholder:text-gray-400"
          />
          {touched.firstName && !firstName.trim() && (
            <p className="text-xs text-red-500 mt-1">First name is required.</p>
          )}
        </div>

        <div>
          <label htmlFor="onb-last-name" className="block text-sm font-medium text-gray-700 mb-1.5">
            Last name <span className="text-red-400">*</span>
          </label>
          <input
            id="onb-last-name"
            type="text"
            value={lastName}
            onChange={(e) => onLastNameChange(e.target.value)}
            onBlur={() => setTouched((t) => ({ ...t, lastName: true }))}
            placeholder="Your last name"
            className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all duration-200 placeholder:text-gray-400"
          />
          {touched.lastName && !lastName.trim() && (
            <p className="text-xs text-red-500 mt-1">Last name is required.</p>
          )}
        </div>

        <div>
          <label htmlFor="onb-nickname" className="block text-sm font-medium text-gray-700 mb-1.5">
            Nickname <span className="text-gray-400 font-normal">(optional)</span>
          </label>
          <input
            id="onb-nickname"
            type="text"
            value={nickname}
            onChange={(e) => onNicknameChange(e.target.value)}
            placeholder="What should we call you?"
            className="w-full px-4 py-3 text-sm border border-gray-200 rounded-xl bg-white focus:ring-2 focus:ring-primary-500/20 focus:border-primary-500 transition-all duration-200 placeholder:text-gray-400"
          />
        </div>
      </div>

      <button
        type="submit"
        disabled={!canContinue}
        className="w-full flex items-center justify-center gap-2 py-3 px-6 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
      >
        Continue
        <ArrowRight className="h-4 w-4" />
      </button>
    </form>
  )
}
