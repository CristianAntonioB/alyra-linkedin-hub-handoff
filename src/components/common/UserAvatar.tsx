// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { Profile } from '@/lib/types'

export type AvatarSize = 'xs' | 'sm' | 'md' | 'lg'

interface UserAvatarProps {
  profile: Profile | null
  size?: AvatarSize
  showName?: boolean
  className?: string
}

const sizeClasses: Record<AvatarSize, { container: string; text: string }> = {
  xs: { container: 'h-5 w-5 text-xs', text: 'text-xs' },
  sm: { container: 'h-6 w-6 text-xs', text: 'text-sm' },
  md: { container: 'h-8 w-8 text-sm', text: 'text-base' },
  lg: { container: 'h-10 w-10 text-base', text: 'text-lg' },
}

export function UserAvatar({ profile, size = 'md', showName = false, className = '' }: UserAvatarProps) {
  if (!profile) {
    return null
  }

  const { container, text } = sizeClasses[size]

  // Get initials from name
  const getInitials = (name: string) => {
    const cleaned = name.replace(/\s*\([^)]*\)/g, '').trim()
    const parts = cleaned.split(' ')
    if (parts.length >= 2) {
      return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
    }
    return cleaned.substring(0, 2).toUpperCase()
  }

  const initials = getInitials(profile.name)

  return (
    <div className={`flex items-center gap-2 ${className}`}>
      {profile.avatar_url ? (
        <img
          src={profile.avatar_url}
          alt={profile.name}
          className={`${container} rounded-full object-cover`}
        />
      ) : (
        <div
          className={`${container} rounded-full bg-primary-100 text-primary-700 flex items-center justify-center font-medium`}
        >
          {initials}
        </div>
      )}
      {showName && <span className={`${text} font-medium`}>{profile.name}</span>}
    </div>
  )
}
