// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import type { CustomRole, RolePermissions } from '@/lib/types'

export function useRoles() {
  const [roles, setRoles] = useState<CustomRole[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchRoles = useCallback(async () => {
    setLoading(true)
    setError(null)

    const { data, error: fetchError } = await supabase
      .from('custom_roles')
      .select('*')
      .order('is_owner_role', { ascending: false })
      .order('name', { ascending: true })

    if (fetchError) {
      setError('Failed to load roles')
      console.error('Error fetching roles:', fetchError)
    } else {
      setRoles(data as CustomRole[])
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    fetchRoles()
  }, [fetchRoles])

  const createRole = useCallback(
    async (role: { name: string; description?: string; permissions: RolePermissions; color?: string }): Promise<{ success: boolean; error?: string }> => {
      setError(null)

      const { error: insertError } = await supabase
        .from('custom_roles')
        .insert({
          name: role.name,
          description: role.description ?? null,
          permissions: role.permissions,
          color: role.color ?? 'bg-gray-100 text-gray-700',
        })

      if (insertError) {
        const msg = insertError.message.includes('unique')
          ? 'A role with that name already exists'
          : 'Failed to create role'
        setError(msg)
        return { success: false, error: msg }
      }

      await fetchRoles()
      return { success: true }
    },
    [fetchRoles]
  )

  const updateRole = useCallback(
    async (roleId: string, updates: { name?: string; description?: string | null; permissions?: RolePermissions; color?: string }): Promise<{ success: boolean; error?: string }> => {
      setError(null)

      const { error: updateError } = await supabase
        .from('custom_roles')
        .update({
          ...updates,
          updated_at: new Date().toISOString(),
        })
        .eq('id', roleId)

      if (updateError) {
        const msg = updateError.message.includes('unique')
          ? 'A role with that name already exists'
          : 'Failed to update role'
        setError(msg)
        return { success: false, error: msg }
      }

      await fetchRoles()
      return { success: true }
    },
    [fetchRoles]
  )

  const deleteRole = useCallback(
    async (roleId: string): Promise<{ success: boolean; error?: string }> => {
      setError(null)

      const role = roles.find(r => r.id === roleId)
      if (role?.is_owner_role) {
        const msg = 'Cannot delete the owner role'
        setError(msg)
        return { success: false, error: msg }
      }

      const { error: deleteError } = await supabase
        .from('custom_roles')
        .delete()
        .eq('id', roleId)

      if (deleteError) {
        const msg = deleteError.message.includes('violates foreign key')
          ? 'Cannot delete a role that is assigned to users. Reassign them first.'
          : 'Failed to delete role'
        setError(msg)
        return { success: false, error: msg }
      }

      await fetchRoles()
      return { success: true }
    },
    [fetchRoles, roles]
  )

  return {
    roles,
    loading,
    error,
    createRole,
    updateRole,
    deleteRole,
    refetch: fetchRoles,
  }
}
