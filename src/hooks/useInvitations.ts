// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuth } from '@/hooks/useAuth'
import type { InvitationWithRelations, RegistrationMode } from '@/lib/types'

export function useInvitations() {
  const { user } = useAuth()
  const [invitations, setInvitations] = useState<InvitationWithRelations[]>([])
  const [registrationMode, setRegistrationMode] = useState<RegistrationMode>('open')
  const [loading, setLoading] = useState(true)
  const [loadingSettings, setLoadingSettings] = useState(true)

  const fetchInvitations = useCallback(async () => {
    setLoading(true)

    // Hand-maintained types don't declare Relationships, so use unknown cast
    const { data, error } = await supabase
      .from('invitations')
      .select('*, role:custom_roles(*), invited_by_profile:profiles(id, name, email)')
      .order('created_at', { ascending: false })

    if (error) {
      console.error('Error fetching invitations:', error)
    } else {
      setInvitations((data ?? []) as unknown as InvitationWithRelations[])
    }
    setLoading(false)
  }, [])

  const fetchPlatformSettings = useCallback(async () => {
    setLoadingSettings(true)

    const { data, error } = await supabase
      .from('platform_settings')
      .select('registration_mode')
      .limit(1)
      .maybeSingle()

    if (error) {
      console.error('Error fetching platform settings:', error)
    } else if (data) {
      setRegistrationMode(data.registration_mode as RegistrationMode)
    }
    setLoadingSettings(false)
  }, [])

  useEffect(() => {
    fetchInvitations()
    fetchPlatformSettings()
  }, [fetchInvitations, fetchPlatformSettings])

  // Realtime subscription for invitation changes
  useEffect(() => {
    let debounceTimer: ReturnType<typeof setTimeout> | undefined
    const channel = supabase
      .channel('invitations-management')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'invitations' },
        () => {
          clearTimeout(debounceTimer)
          debounceTimer = setTimeout(() => fetchInvitations(), 300)
        }
      )
      .subscribe()

    return () => {
      clearTimeout(debounceTimer)
      supabase.removeChannel(channel)
    }
  }, [fetchInvitations])

  const createInvitation = useCallback(
    async (email: string, roleId: string): Promise<{ success: boolean; error?: string }> => {
      if (!user?.id) return { success: false, error: 'Not authenticated' }

      const { error } = await supabase
        .from('invitations')
        .insert({
          email: email.trim(),
          role_id: roleId,
          invited_by: user.id,
        })

      if (error) {
        // Unique constraint violation → duplicate pending invitation
        if (error.code === '23505') {
          return { success: false, error: 'This email already has a pending approval.' }
        }
        console.error('Error creating invitation:', error)
        return { success: false, error: 'Failed to approve email.' }
      }

      await fetchInvitations()
      return { success: true }
    },
    [user?.id, fetchInvitations]
  )

  const revokeInvitation = useCallback(
    async (invitationId: string): Promise<{ success: boolean; error?: string }> => {
      const { error } = await supabase
        .from('invitations')
        .update({ status: 'revoked', updated_at: new Date().toISOString() })
        .eq('id', invitationId)

      if (error) {
        console.error('Error revoking invitation:', error)
        return { success: false, error: 'Failed to revoke approval.' }
      }

      await fetchInvitations()
      return { success: true }
    },
    [fetchInvitations]
  )

  const resendInvitation = useCallback(
    async (invitationId: string): Promise<{ success: boolean; error?: string }> => {
      // Reset expiration to 7 days from now and set status back to pending
      const newExpiry = new Date()
      newExpiry.setDate(newExpiry.getDate() + 7)

      const { error } = await supabase
        .from('invitations')
        .update({
          status: 'pending',
          expires_at: newExpiry.toISOString(),
          updated_at: new Date().toISOString(),
        })
        .eq('id', invitationId)

      if (error) {
        console.error('Error resending invitation:', error)
        return { success: false, error: 'Failed to extend access window.' }
      }

      await fetchInvitations()
      return { success: true }
    },
    [fetchInvitations]
  )

  const updateRegistrationMode = useCallback(
    async (mode: RegistrationMode): Promise<{ success: boolean; error?: string }> => {
      if (!user?.id) return { success: false, error: 'Not authenticated' }

      // Fetch the singleton settings row id so we can target it with .eq()
      const { data: existing, error: fetchErr } = await supabase
        .from('platform_settings')
        .select('id')
        .limit(1)
        .maybeSingle()

      if (fetchErr) {
        console.error('Error fetching platform settings:', fetchErr)
        return { success: false, error: 'Failed to update registration mode.' }
      }

      if (existing) {
        // Update existing row by id
        const { error } = await supabase
          .from('platform_settings')
          .update({
            registration_mode: mode,
            updated_by: user.id,
            updated_at: new Date().toISOString(),
          })
          .eq('id', existing.id)

        if (error) {
          console.error('Error updating registration mode:', error)
          return { success: false, error: 'Failed to update registration mode.' }
        }
      } else {
        // No row exists yet — insert one
        const { error: insertError } = await supabase
          .from('platform_settings')
          .insert({
            registration_mode: mode,
            updated_by: user.id,
          })

        if (insertError) {
          console.error('Error inserting platform settings:', insertError)
          return { success: false, error: 'Failed to update registration mode.' }
        }
      }

      setRegistrationMode(mode)
      return { success: true }
    },
    [user?.id]
  )

  return {
    invitations,
    registrationMode,
    loading,
    loadingSettings,
    createInvitation,
    revokeInvitation,
    resendInvitation,
    updateRegistrationMode,
    refetch: fetchInvitations,
  }
}
