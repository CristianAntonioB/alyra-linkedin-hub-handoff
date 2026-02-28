// Copyright (c) 2026 Cristian Batista. All rights reserved.
// Licensed under the PolyForm Noncommercial License 1.0.0.
// Commercial use of this software is strictly prohibited.

/** US timezone options for the scheduling dropdown */
export const US_TIMEZONE_OPTIONS = [
  { value: 'America/New_York', label: 'Eastern Time (ET)' },
  { value: 'America/Chicago', label: 'Central Time (CT)' },
  { value: 'America/Denver', label: 'Mountain Time (MT)' },
  { value: 'America/Los_Angeles', label: 'Pacific Time (PT)' },
  { value: 'America/Anchorage', label: 'Alaska Time (AKT)' },
  { value: 'Pacific/Honolulu', label: 'Hawaii Time (HT)' },
  { value: 'UTC', label: 'UTC' },
] as const

const RECOGNIZED_IANA: Set<string> = new Set(US_TIMEZONE_OPTIONS.map((o) => o.value))

/**
 * Detect the user's browser timezone. Returns the IANA identifier if it
 * matches one of our supported US timezones, otherwise falls back to
 * America/New_York.
 */
export function detectUserTimezone(): string {
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    return RECOGNIZED_IANA.has(tz) ? tz : 'America/New_York'
  } catch {
    return 'America/New_York'
  }
}

/**
 * Convert a naive date + time in a given IANA timezone to a UTC Date object.
 * Handles DST automatically via the Intl engine.
 */
export function toUTCDate(dateStr: string, timeStr: string, timezone: string): Date {
  const asUTC = new Date(dateStr + 'T' + timeStr + 'Z')
  const inTZ = new Date(asUTC.toLocaleString('en-US', { timeZone: timezone }))
  const inUTC = new Date(asUTC.toLocaleString('en-US', { timeZone: 'UTC' }))
  const offsetMs = inTZ.getTime() - inUTC.getTime()
  return new Date(asUTC.getTime() - offsetMs)
}

const TZ_ABBREVIATIONS: Record<string, string> = {
  'America/New_York': 'ET',
  'America/Chicago': 'CT',
  'America/Denver': 'MT',
  'America/Los_Angeles': 'PT',
  'America/Anchorage': 'AKT',
  'Pacific/Honolulu': 'HT',
  UTC: 'UTC',
}

/** Get a short abbreviation for a timezone (e.g. "ET", "PT"). */
export function getTimezoneAbbreviation(timezone: string): string {
  return TZ_ABBREVIATIONS[timezone] || timezone
}
