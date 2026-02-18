import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Profile, UserRole, SpecialPermissions } from '@/lib/types'

const USER_LIST_LIMIT = 200

export function useUserManagement() {
  const [users, setUsers] = useState<Profile[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updating, setUpdating] = useState<string | null>(null)

  const fetchUsers = useCallback(async () => {
    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('profiles')
      .select('id, email, name, role, avatar_url, first_name, last_name, nickname, onboarding_completed, notification_prefs, special_permissions, created_at, updated_at')
      .order('created_at', { ascending: true })
      .limit(USER_LIST_LIMIT)

    if (fetchError) {
      setError('Failed to load users')
      console.error('Error fetching users:', fetchError)
    } else {
      setUsers(data as Profile[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchUsers()
  }, [fetchUsers])

  // Realtime subscription for live user updates
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | undefined
    const channel = supabase
      .channel('profiles-management')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'profiles',
        },
        () => {
          clearTimeout(debounceTimer)
          debounceTimer = setTimeout(() => {
            fetchUsers()
          }, 300)
        }
      )
      .subscribe()

    return () => {
      clearTimeout(debounceTimer)
      supabase.removeChannel(channel)
    }
  }, [fetchUsers])

  const updateUserRole = useCallback(
    async (userId: string, newRole: UserRole): Promise<{ success: boolean; error?: string }> => {
      setUpdating(userId)
      setError(null)

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ role: newRole, updated_at: new Date().toISOString() })
        .eq('id', userId)

      setUpdating(null)

      if (updateError) {
        const errorMessage = 'Failed to update user role'
        setError(errorMessage)
        console.error('Error updating role:', updateError)
        return { success: false, error: errorMessage }
      }

      // Optimistically update local state
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, role: newRole } : u))
      )

      return { success: true }
    },
    []
  )

  const updateUserPermissions = useCallback(
    async (userId: string, perms: SpecialPermissions): Promise<{ success: boolean; error?: string }> => {
      setUpdating(userId)
      setError(null)

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ special_permissions: perms, updated_at: new Date().toISOString() })
        .eq('id', userId)

      setUpdating(null)

      if (updateError) {
        const errorMessage = 'Failed to update user permissions'
        setError(errorMessage)
        console.error('Error updating permissions:', updateError)
        return { success: false, error: errorMessage }
      }

      // Optimistically update local state
      setUsers((prev) =>
        prev.map((u) => (u.id === userId ? { ...u, special_permissions: perms } : u))
      )

      return { success: true }
    },
    []
  )

  return {
    users,
    loading,
    error,
    updating,
    updateUserRole,
    updateUserPermissions,
    refetch: fetchUsers,
  }
}
