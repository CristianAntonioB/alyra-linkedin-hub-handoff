// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * API Retry Utility (Phase 22)
 *
 * Exponential backoff with jitter for resilient API calls.
 * Retries on network errors and 5xx responses, NOT on 4xx.
 */

export interface RetryOptions {
  maxRetries?: number
  backoff?: number      // base delay in ms
  maxDelay?: number     // cap in ms
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  backoff: 500,
  maxDelay: 10_000,
}

/**
 * Returns true for errors that should trigger a retry:
 * - Network errors (no HTTP status)
 * - 5xx server errors
 * - Rate-limit 429 responses
 */
function isRetryable(error: unknown): boolean {
  if (error instanceof TypeError) {
    // fetch network failures throw TypeError
    return true
  }
  if (error instanceof Error) {
    const msg = error.message.toLowerCase()
    // Match common patterns: "500", "502", "503", "429", "network"
    if (/\b(5\d{2}|429)\b/.test(msg)) return true
    if (msg.includes('network') || msg.includes('fetch') || msg.includes('timeout')) return true
  }
  return false
}

/**
 * Wrap any async function with retry logic.
 *
 * ```ts
 * const result = await withRetry(() => fetchData(), { maxRetries: 3, backoff: 500 })
 * ```
 */
export async function withRetry<T>(
  fn: () => Promise<T>,
  options?: RetryOptions
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options }
  let lastError: unknown

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      return await fn()
    } catch (error) {
      lastError = error

      // Don't retry on the last attempt or non-retryable errors
      if (attempt >= opts.maxRetries || !isRetryable(error)) {
        throw error
      }

      // Exponential backoff with jitter
      const delay = Math.min(
        opts.backoff * Math.pow(2, attempt) + Math.random() * opts.backoff,
        opts.maxDelay
      )

      await new Promise(resolve => setTimeout(resolve, delay))
    }
  }

  throw lastError
}
