// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { Profile } from '@/lib/types'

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
      .select('*, role:custom_roles(*)')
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
    async (userId: string, newRoleId: string): Promise<{ success: boolean; error?: string }> => {
      setUpdating(userId)
      setError(null)

      const { error: updateError } = await supabase
        .from('profiles')
        .update({ role_id: newRoleId, updated_at: new Date().toISOString() })
        .eq('id', userId)

      setUpdating(null)

      if (updateError) {
        const errorMessage = 'Failed to update user role'
        setError(errorMessage)
        console.error('Error updating role:', updateError)
        return { success: false, error: errorMessage }
      }

      // Re-fetch to get the updated joined role object
      await fetchUsers()

      return { success: true }
    },
    [fetchUsers]
  )

  const deactivateUser = useCallback(
    async (userId: string): Promise<{ success: boolean; error?: string }> => {
      setUpdating(userId)
      setError(null)

      const { error: rpcError } = await supabase.rpc('deactivate_user', { p_user_id: userId })

      setUpdating(null)

      if (rpcError) {
        const errorMessage = rpcError.message || 'Failed to deactivate user'
        setError(errorMessage)
        console.error('Error deactivating user:', rpcError)
        return { success: false, error: errorMessage }
      }

      await fetchUsers()
      return { success: true }
    },
    [fetchUsers]
  )

  const reactivateUser = useCallback(
    async (userId: string): Promise<{ success: boolean; error?: string }> => {
      setUpdating(userId)
      setError(null)

      const { error: rpcError } = await supabase.rpc('reactivate_user', { p_user_id: userId })

      setUpdating(null)

      if (rpcError) {
        const errorMessage = rpcError.message || 'Failed to reactivate user'
        setError(errorMessage)
        console.error('Error reactivating user:', rpcError)
        return { success: false, error: errorMessage }
      }

      await fetchUsers()
      return { success: true }
    },
    [fetchUsers]
  )

  return {
    users,
    loading,
    error,
    updating,
    updateUserRole,
    deactivateUser,
    reactivateUser,
    refetch: fetchUsers,
  }
}
