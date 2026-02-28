// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { useAuth } from '@/hooks/useAuth'
import { useBranding } from '@/hooks/useBranding'
import { supabase } from '@/lib/supabase'
import { OnboardingStep1 } from '@/components/onboarding/OnboardingStep1'
import { OnboardingStep2 } from '@/components/onboarding/OnboardingStep2'
import { OnboardingStep3 } from '@/components/onboarding/OnboardingStep3'

const TOTAL_STEPS = 3

export function Onboarding() {
  const navigate = useNavigate()
  const { user, profile, refreshProfile } = useAuth()
  const { appName, tagline, footerText, logoUrl } = useBranding()
  const [step, setStep] = useState(1)
  const [saving, setSaving] = useState(false)

  // Form state
  const [firstName, setFirstName] = useState(profile?.first_name || '')
  const [lastName, setLastName] = useState(profile?.last_name || '')
  const [nickname, setNickname] = useState(profile?.nickname || '')
  const [avatarUrl, setAvatarUrl] = useState(profile?.avatar_url || null)

  // Already completed — go to dashboard
  if (profile?.onboarding_completed) {
    return <Navigate to="/" replace />
  }

  const displayName = nickname.trim() || firstName.trim() || profile?.name || 'User'
  const fullName = `${firstName.trim()} ${lastName.trim()}`.trim()

  const handleStep1Continue = async () => {
    // Save name fields immediately so they persist even if user leaves
    if (user) {
      await supabase
        .from('profiles')
        .update({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          nickname: nickname.trim() || null,
          name: fullName || profile?.name || 'User',
        })
        .eq('id', user.id)
    }
    setStep(2)
  }

  const handleAvatarUploaded = (url: string) => {
    setAvatarUrl(url)
  }

  const handleFinish = async () => {
    if (!user) return
    setSaving(true)

    const { error } = await supabase
      .from('profiles')
      .update({
        first_name: firstName.trim(),
        last_name: lastName.trim(),
        nickname: nickname.trim() || null,
        name: fullName || profile?.name || 'User',
        onboarding_completed: true,
      })
      .eq('id', user.id)

    if (error) {
      console.error('Failed to complete onboarding:', error)
      setSaving(false)
      return
    }

    await refreshProfile()
    navigate('/', { replace: true })
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel — Brand */}
      <div className="hidden lg:flex lg:w-5/12 bg-gradient-to-br from-primary-600 via-primary-700 to-purple-700 p-12 flex-col justify-between relative overflow-hidden">
        {/* Decorative circles */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative z-10">
          {logoUrl ? (
            <img src={logoUrl} alt={appName} className="h-12 max-w-[200px] object-contain mb-2" />
          ) : (
            <h1 className="text-4xl font-bold text-white mb-2">{appName}</h1>
          )}
          <p className="text-primary-100 text-lg">{tagline}</p>
        </div>

        <div className="relative z-10 space-y-6">
          <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-6">
            <p className="text-white/90 text-lg font-medium leading-relaxed">
              "Set up your profile in seconds and start creating LinkedIn content that drives results."
            </p>
          </div>
        </div>

        <div className="relative z-10">
          <p className="text-primary-200 text-sm">
            {footerText}
          </p>
        </div>
      </div>

      {/* Right Panel — Wizard */}
      <div className="w-full lg:w-7/12 flex flex-col items-center justify-center p-6 sm:p-8 bg-surface-base">
        {/* Mobile Logo */}
        <div className="lg:hidden text-center mb-8">
          {logoUrl ? (
            <img src={logoUrl} alt={appName} className="h-10 max-w-[180px] object-contain mx-auto mb-1" />
          ) : (
            <h1 className="text-3xl font-bold text-primary-600">{appName}</h1>
          )}
          <p className="text-gray-500 mt-1">{tagline}</p>
        </div>

        {/* Progress dots */}
        <div className="flex items-center gap-2 mb-10">
          {Array.from({ length: TOTAL_STEPS }, (_, i) => (
            <div
              key={i}
              className={`h-2 rounded-full transition-all duration-300 ${
                i + 1 === step
                  ? 'w-8 bg-primary-500'
                  : i + 1 < step
                    ? 'w-2 bg-primary-400'
                    : 'w-2 bg-gray-200'
              }`}
            />
          ))}
        </div>

        {/* Step content */}
        {step === 1 && (
          <OnboardingStep1
            firstName={firstName}
            lastName={lastName}
            nickname={nickname}
            onFirstNameChange={setFirstName}
            onLastNameChange={setLastName}
            onNicknameChange={setNickname}
            onContinue={handleStep1Continue}
          />
        )}

        {step === 2 && user && (
          <OnboardingStep2
            userId={user.id}
            avatarUrl={avatarUrl}
            displayName={fullName || 'User'}
            onAvatarUploaded={handleAvatarUploaded}
            onContinue={() => setStep(3)}
            onSkip={() => setStep(3)}
          />
        )}

        {step === 3 && (
          <OnboardingStep3
            displayName={displayName}
            avatarUrl={avatarUrl}
            onFinish={handleFinish}
            saving={saving}
          />
        )}

        {/* Mobile footer */}
        <p className="lg:hidden text-center text-sm text-gray-400 mt-8">
          {footerText}
        </p>
      </div>
    </div>
  )
}
