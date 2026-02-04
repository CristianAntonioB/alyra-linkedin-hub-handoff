import { useEffect, useState, type ReactNode } from 'react'
import { supabase } from '@/lib/supabase'
import type { User, Session } from '@supabase/supabase-js'
import type { Database, Profile } from '@/lib/types'
import { AuthContext } from '@/contexts/auth-context'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [profile, setProfile] = useState<Profile | null>(null)
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchProfile = async (userId: string, userEmail?: string) => {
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
  }

  const refreshProfile = async () => {
    if (user) {
      const profileData = await fetchProfile(user.id)
      setProfile(profileData)
    }
  }

  useEffect(() => {
    let isMounted = true
    let initialSessionHandled = false

    if (import.meta.env.DEV) console.log('🔐 Setting up auth listener...')

    // Use onAuthStateChange as primary - it fires INITIAL_SESSION immediately
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        if (import.meta.env.DEV) console.log('🔔 Auth event:', event, session ? 'has session' : 'no session')

        if (!isMounted) return

        // Mark that we've handled the initial session
        if (event === 'INITIAL_SESSION') {
          initialSessionHandled = true
        }

        setSession(session)
        setUser(session?.user ?? null)

        if (session?.user) {
          const profileData = await fetchProfile(session.user.id, session.user.email)
          setProfile(profileData)
        } else {
          setProfile(null)
          setError(null)
        }

        setLoading(false)
      }
    )

    // Fallback timeout - if INITIAL_SESSION doesn't fire, assume no session
    const timeout = setTimeout(() => {
      if (isMounted && !initialSessionHandled) {
        if (import.meta.env.DEV) console.warn('⚠️ Auth timeout - assuming no session')
        setLoading(false)
        // Don't set error - just redirect to login
      }
    }, 5000)

    return () => {
      isMounted = false
      clearTimeout(timeout)
      subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    await supabase.auth.signOut()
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
