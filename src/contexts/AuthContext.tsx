// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

import { useCallback, useEffect, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { User, Session } from '@supabase/supabase-js'
import type { Database, Profile } from '@/lib/types'
import { AuthContext } from '@/contexts/authTypes'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [accessDenied, setAccessDenied] = useState(false)
  const [accountDeactivated, setAccountDeactivated] = useState(false)

  const fetchProfile = useCallback(async (userId: string, userEmail?: string, userMetadata?: Record<string, unknown>) => {
    try {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*, role:custom_roles(*)')
        .eq('id', userId)
        .single()

      if (fetchError) {
        // If profile doesn't exist, check registration access then create
        if (fetchError.code === 'PGRST116' && userEmail) {
          // Check if this user is allowed to register
          const { data: accessData, error: accessError } = await supabase
            .rpc('check_registration_access', { p_email: userEmail })

          if (accessError) {
            console.error('Error checking registration access:', accessError)
            setError('Could not verify registration access.')
            return null
          }

          const access = accessData?.[0]
          if (!access?.allowed) {
            setAccessDenied(true)
            return null
          }

          setAccessDenied(false)

          const profileInsert: Database['public']['Tables']['profiles']['Insert'] = {
            id: userId,
            email: userEmail,
            name:
              (userMetadata?.full_name as string) ??
              (userMetadata?.name as string) ??
              userEmail.split('@')[0],
            avatar_url:
              (userMetadata?.avatar_url as string) ??
              (userMetadata?.picture as string) ??
              null,
            role_id: access.assigned_role_id ?? undefined,
            onboarding_completed: false,
          }

          const { data: newProfile, error: insertError } = await supabase
            .from('profiles')
            .insert(profileInsert)
            .select('*, role:custom_roles(*)')
            .single()

          if (insertError) {
            console.error('Error creating profile:', insertError)
            setError(`Could not create profile: ${insertError.message}`)
            return null
          }
          setError(null)
          return newProfile as Profile
        }
        console.error('Error fetching profile:', fetchError)
        setError(`Could not load profile: ${fetchError.message}`)
        return null
      }

      setError(null)

      // Check if user has been deactivated
      const profileData = data as Profile
      if (!profileData.is_active) {
        setAccountDeactivated(true)
        return null
      }
      setAccountDeactivated(false)
      return profileData
    } catch (err) {
      console.error('Error fetching profile:', err)
      setError(`Could not load profile: ${err instanceof Error ? err.message : String(err)}`)
      return null
    }
  }, [])

  const refreshProfile = async () => {
    if (user) {
      const profileData = await fetchProfile(user.id)
      setProfile(profileData)
    }
  }

  // Effect 1: Listen for auth state changes.
  // IMPORTANT: Do NOT make any Supabase API calls inside onAuthStateChange —
  // the SDK holds a navigator lock during the callback and any Supabase query
  // would internally call getSession() which re-acquires the same lock → deadlock.
  useEffect(() => {
    // Cleanup legacy key used by older builds to avoid cross-account/project bleed.
    if (typeof window !== 'undefined') {
      localStorage.removeItem('supabase-auth')
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      (_event, nextSession) => {
        setSession(nextSession)
        setUser(nextSession?.user ?? null)
        if (!nextSession?.user) {
          setProfile(null)
          setError(null)
        }
        setLoading(false)
      }
    )

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  // Effect 2: Fetch profile whenever user changes (runs outside the auth lock).
  useEffect(() => {
    if (!user) {
      setProfile(null)
      return
    }

    let cancelled = false

    fetchProfile(user.id, user.email ?? undefined, user.user_metadata).then((profileData) => {
      if (!cancelled) {
        setProfile(profileData)
      }
    })

    return () => {
      cancelled = true
    }
  }, [user, fetchProfile])

  const signOut = async () => {
    try {
      await supabase.auth.signOut()
    } catch {
      // Clear local state even if server call fails (e.g. project paused)
    }
    setUser(null)
    setProfile(null)
    setSession(null)
    setError(null)
    setAccessDenied(false)
    setAccountDeactivated(false)
  }

  return (
    <AuthContext.Provider value={{ user, profile, session, loading, error, accessDenied, accountDeactivated, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}
