import { useAuth as useAuthContext } from '@/contexts/AuthContext'
import { permissions } from '@/lib/utils'

export function useAuth() {
  const auth = useAuthContext()

  const role = auth.profile?.role ?? 'content_lead'

  return {
    ...auth,
    role,
    // Permission helpers
    canCreatePost: permissions.canCreatePost(role),
    canEditPost: permissions.canEditPost(role),
    canDeletePost: permissions.canDeletePost(role),
    canApprovePost: permissions.canApprovePost(role),
    canMoveToReview: permissions.canMoveToReview(role),
    canViewAllUsers: permissions.canViewAllUsers(role),
    // Role checks
    isFounder: role === 'founder',
    isContentLead: role === 'content_lead',
    isAdmin: role === 'admin',
  }
}
