import { createClient, SupabaseClient } from '@supabase/supabase-js'
import type { Database } from './types'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Check for missing env vars and provide helpful error in console
export const isMissingEnvVars = !supabaseUrl || !supabaseAnonKey

if (isMissingEnvVars) {
  console.error(
    '⚠️ Missing Supabase environment variables!\n' +
    'Please set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your Vercel environment variables.\n' +
    'Current values: URL=' + (supabaseUrl || 'undefined') + ', KEY=' + (supabaseAnonKey ? '[set]' : 'undefined')
  )
}

// Create client with fallback empty strings (will fail gracefully on API calls)
export const supabase: SupabaseClient<Database> = createClient<Database>(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder-key'
)
