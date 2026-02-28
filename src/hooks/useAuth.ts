// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useContext } from 'react'
import { AuthContext } from '@/contexts/authTypes'
import { permissions } from '@/lib/utils'

export function useAuth() {
  const auth = useContext(AuthContext)

  if (auth === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  const rolePerms = auth.profile?.role?.permissions ?? null

  return {
    ...auth,
    role: auth.profile?.role ?? null,
    roleName: auth.profile?.role?.name ?? 'Unknown',
    // Permission helpers (derived from role permissions, not role name)
    canCreatePost: permissions.canCreatePost(rolePerms),
    canEditPost: permissions.canEditPost(rolePerms),
    canDeletePost: permissions.canDeletePost(rolePerms),
    canApprovePost: permissions.canApprovePost(rolePerms),
    canMoveToReview: permissions.canMoveToReview(rolePerms),
    canViewAllUsers: permissions.canViewAllUsers(rolePerms),
    canManageUsers: permissions.canManageUsers(rolePerms),
    canConfigureAI: permissions.canConfigureAI(rolePerms),
    canUseAIGeneration: permissions.canUseAIGeneration(rolePerms),
    canManageTemplates: permissions.canManageTemplates(rolePerms),
    canViewAIMetrics: permissions.canViewAIMetrics(rolePerms),
    canAccessSettings: permissions.canAccessSettings(rolePerms),
    canManageBranding: permissions.canManageBranding(rolePerms),
    canManageStrategy: permissions.canManageStrategy(rolePerms),
    canPublishLinkedIn: permissions.canPublishLinkedIn(rolePerms),
    canScheduleLinkedIn: permissions.canScheduleLinkedIn(rolePerms),
    canManagePublishingStatus: permissions.canManagePublishingStatus(rolePerms),
  }
}
