// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Extract the actual error message from a Supabase Edge Function error.
 *
 * supabase.functions.invoke() returns a FunctionsHttpError on non-2xx whose
 * .message is always "Edge Function returned a non-2xx status code".
 * The real error is in the Response stored at error.context (body unconsumed).
 */
export async function extractEdgeFunctionError(
  error: { message?: string; context?: unknown },
  fallback: string
): Promise<string> {
  // Try to parse the Response body from FunctionsHttpError.context
  const ctx = error?.context
  if (ctx && typeof (ctx as Response).json === 'function') {
    try {
      const body = await (ctx as Response).json()
      // Detect Supabase gateway JWT errors (format: { code, message })
      if (typeof body?.message === 'string' && /Invalid JWT|JWT expired/i.test(body.message)) {
        return 'Your session has expired. Please refresh the page or sign in again.'
      }
      if (typeof body?.error === 'string' && body.error.length > 0) {
        return body.error
      }
    } catch {
      // Body already consumed or not JSON — fall through
    }
  }

  // Use error.message if it's not the generic supabase-js string
  const generic = 'Edge Function returned a non-2xx status code'
  if (error?.message && error.message !== generic) {
    return error.message
  }

  return fallback
}
