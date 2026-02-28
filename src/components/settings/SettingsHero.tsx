// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import type { Profile } from '@/lib/types'

interface SettingsHeroProps {
  profile: Profile | null
}

export function SettingsHero({ profile }: SettingsHeroProps) {
  const roleLabel = profile?.role?.name ?? 'User'
  const roleColor = profile?.role?.color ?? 'bg-white/20 text-white'

  return (
    <div className="relative overflow-hidden rounded-2xl bg-gradient-brand p-6 sm:p-8 text-white animate-fade-in">
      {/* Decorative circles */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -translate-y-1/2 translate-x-1/3" />
      <div className="absolute bottom-0 left-1/2 w-48 h-48 bg-white/5 rounded-full translate-y-1/2" />

      <div className="relative z-10 flex items-center gap-5">
        {profile?.avatar_url ? (
          <img
            src={profile.avatar_url}
            alt={profile.name}
            className="h-16 w-16 rounded-2xl object-cover ring-4 ring-white/20"
          />
        ) : (
          <div className="h-16 w-16 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center">
            <span className="text-2xl font-bold text-white">
              {profile?.name?.charAt(0).toUpperCase() || 'U'}
            </span>
          </div>
        )}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">{profile?.nickname || profile?.first_name || profile?.name || 'User'}</h1>
          <p className="text-white/70 text-sm mt-0.5">{profile?.email}</p>
          <span className={`inline-block mt-2 px-3 py-0.5 text-xs font-semibold rounded-full capitalize ${roleColor}`}>
            {roleLabel}
          </span>
        </div>
      </div>
    </div>
  )
}
