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

  const fetchProfile = useCallback(async (userId: string, userEmail?: string) => {
    try {
      const { data, error: fetchError } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .single()

      if (fetchError) {
        // If profile doesn't exist, create it (fallback for failed trigger)
        if (fetchError.code === 'PGRST116' && userEmail) {
          const profileInsert: Database['public']['Tables']['profiles']['Insert'] = {
            id: userId,
            email: userEmail,
            name: userEmail.split('@')[0],
            role: 'content_lead',
          }

          const { data: newProfile, error: insertError } = await supabase
            .from('profiles')
            .insert(profileInsert)
            .select()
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
      return data as Profile
    } catch (err) {
      console.error('Error fetching profile:', err)
      setError(`Could not load profile: ${err instanceof Error ? err.message : String(err)}`)
      return null
    }
  }, [])

  const applySession = useCallback(async (nextSession: Session | null, isMounted: () => boolean) => {
    if (!isMounted()) return

    setSession(nextSession)
    setUser(nextSession?.user ?? null)

    if (!nextSession?.user) {
      setProfile(null)
      setError(null)
      return
    }

    const profileData = await fetchProfile(nextSession.user.id, nextSession.user.email)
    if (!isMounted()) return
    setProfile(profileData)
  }, [fetchProfile])

  const refreshProfile = async () => {
    if (user) {
      const profileData = await fetchProfile(user.id)
      setProfile(profileData)
    }
  }

  useEffect(() => {
    let isMounted = true
    const mounted = () => isMounted

    console.log('[AUTH] Setting up auth listener...')

    // Cleanup legacy key used by older builds to avoid cross-account/project bleed.
    if (typeof window !== 'undefined') {
      localStorage.removeItem('supabase-auth')
    }

    // Listen for auth changes first to avoid missing events during bootstrap.
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('[AUTH] onAuthStateChange:', event, session ? 'has session' : 'no session')
        await applySession(session, mounted)
        if (!mounted()) return
        console.log('[AUTH] onAuthStateChange: setLoading(false)')
        setLoading(false)
      }
    )

    // Explicit bootstrap to avoid relying solely on INITIAL_SESSION timing.
    ;(async () => {
      try {
        console.log('[AUTH] Calling getSession()...')
        const { data, error: sessionError } = await supabase.auth.getSession()
        console.log('[AUTH] getSession() returned:', data.session ? 'has session' : 'no session', sessionError)
        if (sessionError) {
          throw sessionError
        }

        const nextSession = data.session ?? null

        // Validate the session with the auth server. If invalid, clear it.
        if (nextSession) {
          const { data: userData, error: userError } = await supabase.auth.getUser()
          if (userError || !userData.user) {
            await supabase.auth.signOut()
            await applySession(null, mounted)
          } else {
            await applySession(nextSession, mounted)
          }
        } else {
          await applySession(null, mounted)
        }
      } catch (err) {
        if (!mounted()) return
        const message = err instanceof Error ? err.message : String(err)
        setError(`Auth initialization failed: ${message}`)
        setSession(null)
        setUser(null)
        setProfile(null)
      } finally {
        console.log('[AUTH] IIFE finally block, mounted:', mounted())
        if (mounted()) setLoading(false)
      }
    })()

    return () => {
      isMounted = false
      subscription.unsubscribe()
    }
  }, [applySession])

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
  }

  return (
    <AuthContext.Provider value={{ user, profile, session, loading, error, signOut, refreshProfile }}>
      {children}
    </AuthContext.Provider>
  )
}
