import { useContext } from 'react'
import { AuthContext } from '@/contexts/authTypes'
import { permissions } from '@/lib/utils'

export function useAuth() {
  const auth = useContext(AuthContext)

  if (auth === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }

  const role = auth.profile?.role ?? 'content_lead'

  return {
    ...auth,
    role,
    // Permission helpers
    canCreatePost: permissions.canCreatePost(role),
    canEditPost: permissions.canEditPost(role),
    canDeletePost: permissions.canDeletePost(role),
    canApprovePost: permissions.canApprovePost(role, auth.profile?.special_permissions),
    canMoveToReview: permissions.canMoveToReview(role),
    canViewAllUsers: permissions.canViewAllUsers(role),
    canManageUsers: permissions.canManageUsers(role),
    // Phase 8: AI & Settings permissions
    canConfigureAI: permissions.canConfigureAI(role),
    canUseAIGeneration: permissions.canUseAIGeneration(role),
    canManageTemplates: permissions.canManageTemplates(role),
    canViewAIMetrics: permissions.canViewAIMetrics(role),
    canAccessSettings: permissions.canAccessSettings(role),
    canManageBranding: permissions.canManageBranding(role),
    // Phase 31: LinkedIn publish/schedule permissions
    canPublishLinkedIn: permissions.canPublishLinkedIn(role, auth.profile?.special_permissions),
    canScheduleLinkedIn: permissions.canScheduleLinkedIn(role, auth.profile?.special_permissions),
    canManagePublishingStatus: permissions.canManagePublishingStatus(role, auth.profile?.special_permissions),
    // Role checks
    isFounder: role === 'founder',
    isContentLead: role === 'content_lead',
    isAdmin: role === 'admin',
  }
}
