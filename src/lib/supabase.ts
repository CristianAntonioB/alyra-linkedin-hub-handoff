import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Debug: Log in development only
if (import.meta.env.DEV) {
  console.log('🔧 Supabase Config:', {
    url: supabaseUrl ? supabaseUrl.substring(0, 30) + '...' : 'MISSING',
    keySet: !!supabaseAnonKey
  })
}

// Check for missing env vars and provide helpful error in console
export const isMissingEnvVars = !supabaseUrl || !supabaseAnonKey

// Export the URL for debugging in UI
export const supabaseUrlForDebug = supabaseUrl || 'MISSING'

// Create client with lock disabled to prevent hanging
export const supabase: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key',
  {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: true,
      flowType: 'implicit',
      // Disable lock to prevent hanging on getSession()
      lock: 'no-op' as any,
      storageKey: 'supabase-auth',
    }
  }
)
