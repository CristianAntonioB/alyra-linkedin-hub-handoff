// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/**
 * Convert a naive date + time in a given IANA timezone to a UTC Date object.
 * Handles DST automatically via Deno's V8 Intl engine.
 */
export function toUTCDate(dateStr: string, timeStr: string, timezone: string): Date {
  const asUTC = new Date(dateStr + 'T' + timeStr + 'Z')
  const inTZ = new Date(asUTC.toLocaleString('en-US', { timeZone: timezone }))
  const inUTC = new Date(asUTC.toLocaleString('en-US', { timeZone: 'UTC' }))
  const offsetMs = inTZ.getTime() - inUTC.getTime()
  return new Date(asUTC.getTime() - offsetMs)
}
