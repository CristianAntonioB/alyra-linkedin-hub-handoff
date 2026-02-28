// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { UserX } from 'lucide-react'
import { useAuth } from '@/hooks/useAuth'
import { useBranding } from '@/hooks/useBranding'

export function AccountDeactivated() {
  const { signOut } = useAuth()
  const { appName, tagline, footerText, logoUrl, gradientStart, gradientEnd } = useBranding()

  const handleSignOut = async () => {
    await signOut()
  }

  return (
    <div className="min-h-screen flex">
      {/* Left Panel — Brand */}
      <div
        className="hidden lg:flex lg:w-1/2 p-12 flex-col justify-between relative overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${gradientStart}, ${gradientEnd})` }}
      >
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/2" />
        <div className="absolute bottom-0 left-0 w-96 h-96 bg-white/5 rounded-full translate-y-1/2 -translate-x-1/2" />

        <div className="relative z-10">
          {logoUrl ? (
            <img src={logoUrl} alt={appName} className="h-12 max-w-[200px] object-contain mb-2" />
          ) : (
            <h1 className="text-4xl font-bold text-white mb-2">{appName}</h1>
          )}
          <p className="text-white/70">{tagline}</p>
        </div>

        <div className="relative z-10">
          {footerText && <p className="text-white/40 text-xs">{footerText}</p>}
        </div>
      </div>

      {/* Right Panel — Deactivated */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-8 bg-surface-base">
        <div className="max-w-md w-full text-center">
          {/* Mobile Logo */}
          <div className="lg:hidden mb-8">
            {logoUrl ? (
              <img src={logoUrl} alt={appName} className="h-10 max-w-[180px] object-contain mx-auto mb-1" />
            ) : (
              <h1 className="text-3xl font-bold text-primary-600">{appName}</h1>
            )}
            <p className="text-gray-500 mt-1">{tagline}</p>
          </div>

          <div className="bg-white rounded-2xl border border-gray-100 shadow-card p-8">
            <div className="mx-auto mb-6 h-16 w-16 rounded-2xl bg-red-50 flex items-center justify-center">
              <UserX className="h-8 w-8 text-red-400" />
            </div>

            <h2 className="text-2xl font-semibold text-gray-900 mb-2">Account Deactivated</h2>
            <p className="text-gray-500 mb-8 leading-relaxed">
              Your account has been deactivated by an administrator. Contact the workspace owner for assistance.
            </p>

            <button
              onClick={handleSignOut}
              className="w-full rounded-xl bg-gray-900 px-4 py-3 font-medium text-white hover:bg-gray-800 active:scale-[0.98] transition-all duration-200"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
