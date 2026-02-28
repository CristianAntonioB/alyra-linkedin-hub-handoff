// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Fresh Token Utilities
 *
 * Shared helpers for ensuring Supabase Edge Function calls use a
 * guaranteed-fresh JWT.  Prevents 401 "session expired" errors when
 * the Supabase client's cached token is stale.
 *
 * invokeEdgeFunctionWithAuth uses raw fetch() instead of
 * supabase.functions.invoke() to bypass the SDK's fetchWithAuth
 * middleware, which calls getSession() internally and can race with
 * our explicit token, causing persistent 401 errors.
 */

import { supabase } from '@/lib/supabase'

/* ------------------------------------------------------------------ */
/*  Environment — same values the Supabase client uses                */
/* ------------------------------------------------------------------ */
const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string

/* ------------------------------------------------------------------ */
/*  Error shim compatible with FunctionsHttpError                     */
/* ------------------------------------------------------------------ */

/**
 * Lightweight error that mirrors FunctionsHttpError from
 * @supabase/functions-js so downstream consumers (isJwtError,
 * extractEdgeFunctionError) work unchanged.
 *
 * - `.message`  — human-readable string
 * - `.context`  — the raw Response (body unconsumed)
 */
class EdgeFunctionError extends Error {
  context: Response

  constructor(message: string, response: Response) {
    super(message)
    this.name = 'EdgeFunctionError'
    this.context = response
  }
}

/* ------------------------------------------------------------------ */
/*  JWT error detection                                               */
/* ------------------------------------------------------------------ */

/**
 * Detect whether an edge-function error is a JWT / auth error (401).
 * Checks both the error message and the Response status on `.context`.
 */
export function isJwtError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false
  const msg = String((error as { message?: string }).message || '')
  if (/Invalid JWT|JWT expired/i.test(msg)) return true

  // EdgeFunctionError / FunctionsHttpError stores the Response in .context.
  // Checking .status is synchronous and does NOT consume the body.
  const ctx = (error as { context?: unknown }).context
  if (ctx && typeof (ctx as Response).status === 'number') {
    return (ctx as Response).status === 401
  }
  return false
}

/* ------------------------------------------------------------------ */
/*  Fresh access token                                                */
/* ------------------------------------------------------------------ */

/**
 * Return a guaranteed-fresh Supabase access token, refreshing proactively
 * when the cached session is expired or about to expire (30 s buffer).
 */
export async function getFreshAccessToken(): Promise<{
  accessToken?: string
  error?: string
}> {
  const { data: { session } } = await supabase.auth.getSession()
  if (!session) {
    const { data, error } = await supabase.auth.refreshSession()
    if (error || !data.session) return { error: 'Session expired. Please sign in again.' }
    return { accessToken: data.session.access_token }
  }
  const expiresAt = (session.expires_at ?? 0) * 1000
  if (expiresAt > 0 && expiresAt - 30_000 < Date.now()) {
    const { data, error } = await supabase.auth.refreshSession()
    if (error || !data.session) return { error: 'Session expired. Please sign in again.' }
    return { accessToken: data.session.access_token }
  }
  return { accessToken: session.access_token }
}

/* ------------------------------------------------------------------ */
/*  Raw fetch to Supabase Edge Functions                              */
/* ------------------------------------------------------------------ */

/**
 * Call a Supabase Edge Function via raw fetch(), completely bypassing
 * the SDK's FunctionsClient and fetchWithAuth middleware.
 *
 * Returns { data, error } matching the shape callers already expect.
 * On non-2xx the error is an EdgeFunctionError whose `.context` holds
 * the raw Response (body unconsumed), just like FunctionsHttpError.
 */
async function rawInvokeEdgeFunction<T = any>(
  functionName: string,
  body: Record<string, unknown>,
  accessToken: string
): Promise<{ data: T | null; error: EdgeFunctionError | null }> {
  const url = `${SUPABASE_URL}/functions/v1/${functionName}`

  let response: Response
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'apikey': SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${accessToken}`,
      },
      body: JSON.stringify(body),
    })
  } catch (fetchError) {
    // Network-level failure (DNS, offline, etc.)
    const message =
      fetchError instanceof Error
        ? fetchError.message
        : 'Failed to send a request to the Edge Function'
    return {
      data: null,
      error: new EdgeFunctionError(message, new Response(null, { status: 0 })),
    }
  }

  if (!response.ok) {
    // Non-2xx — return error with the unconsumed Response so that
    // extractEdgeFunctionError can read .json() from it.
    return {
      data: null,
      error: new EdgeFunctionError(
        'Edge Function returned a non-2xx status code',
        response
      ),
    }
  }

  // Success — parse JSON
  try {
    const data = (await response.json()) as T
    return { data, error: null }
  } catch {
    return {
      data: null,
      error: new EdgeFunctionError(
        'Failed to parse Edge Function response as JSON',
        response
      ),
    }
  }
}

/* ------------------------------------------------------------------ */
/*  Public API                                                        */
/* ------------------------------------------------------------------ */

/**
 * Invoke a Supabase Edge Function with guaranteed-fresh auth.
 *
 * Layer 1 (proactive): Gets a fresh token before calling.
 * Layer 2 (reactive):  If the call returns 401, force-refreshes and retries once.
 *
 * Uses raw fetch() to bypass the SDK's fetchWithAuth middleware.
 *
 * This handles ONLY auth concerns.  Wrap the outer call with `withRetry`
 * for network / 5xx resilience.
 */
export async function invokeEdgeFunctionWithAuth<T = any>(
  functionName: string,
  options: { body: Record<string, unknown> }
): Promise<{ data: T | null; error: unknown }> {
  // Layer 1: proactive fresh token
  const pre = await getFreshAccessToken()
  if (pre.error || !pre.accessToken) {
    return { data: null, error: new Error(pre.error || 'No access token available.') }
  }

  const result = await rawInvokeEdgeFunction<T>(
    functionName,
    options.body,
    pre.accessToken
  )

  // Layer 2: reactive 401 fallback — force refresh and retry once
  if (result.error && isJwtError(result.error)) {
    const { data: refreshData, error: refreshError } =
      await supabase.auth.refreshSession()
    if (refreshError || !refreshData.session) {
      return {
        data: null,
        error: new Error('Session expired. Please sign in again.'),
      }
    }
    return rawInvokeEdgeFunction<T>(
      functionName,
      options.body,
      refreshData.session.access_token
    )
  }

  return result
}
