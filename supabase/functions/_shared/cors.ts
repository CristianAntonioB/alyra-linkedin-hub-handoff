// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Shared CORS utility for Supabase Edge Functions
 * Restricts origins to known domains instead of allowing all (*)
 */

// Allowed origins for local development (Vite increments port when default is in use)
const DEV_ORIGINS = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
  'http://localhost:5176',
  'http://localhost:5177',
  'http://localhost:5178',
  'http://localhost:5179',
  'http://localhost:4173',  // Vite preview
  'http://127.0.0.1:5173',
  'http://127.0.0.1:5174',
  'http://127.0.0.1:5175',
  'http://127.0.0.1:5176',
  'http://127.0.0.1:5177',
  'http://127.0.0.1:5178',
  'http://127.0.0.1:5179',
  'http://127.0.0.1:4173',
]

/**
 * Get CORS headers for the given request origin
 * Returns appropriate origin based on whitelist
 */
export function getCorsHeaders(requestOrigin: string | null): Record<string, string> {
  const productionOrigin = Deno.env.get('ALLOWED_ORIGIN') || ''
  const allAllowed = [...DEV_ORIGINS, productionOrigin].filter(Boolean)

  // If origin is in allowed list, reflect it; otherwise use first allowed
  const origin =
    requestOrigin && allAllowed.includes(requestOrigin)
      ? requestOrigin
      : productionOrigin || allAllowed[0]

  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Access-Control-Max-Age': '86400', // Cache preflight for 24 hours
  }
}

/**
 * Handle CORS preflight (OPTIONS) request
 * Returns Response for OPTIONS, null for other methods
 */
export function handleCorsPreflightOrReject(req: Request): Response | null {
  const origin = req.headers.get('Origin')
  const corsHeaders = getCorsHeaders(origin)

  // Always allow OPTIONS for CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders })
  }

  // For non-OPTIONS, verify origin is allowed
  const productionOrigin = Deno.env.get('ALLOWED_ORIGIN') || ''
  const allAllowed = [...DEV_ORIGINS, productionOrigin].filter(Boolean)

  if (origin && !allAllowed.includes(origin)) {
    return new Response(
      JSON.stringify({ success: false, error: 'Origin not allowed' }),
      {
        status: 403,
        headers: { 'Content-Type': 'application/json' },
      }
    )
  }

  return null // Continue processing
}
