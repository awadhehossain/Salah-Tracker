import { CalculationMethod, Coordinates, Madhab, PrayerTimes } from 'adhan'
import type { Ymd } from './dates'

export const METHODS = {
  Karachi: 'University of Islamic Sciences, Karachi',
  MuslimWorldLeague: 'Muslim World League',
  Egyptian: 'Egyptian General Authority',
  UmmAlQura: 'Umm al-Qura, Makkah',
  Dubai: 'Dubai',
  Qatar: 'Qatar',
  Kuwait: 'Kuwait',
  MoonsightingCommittee: 'Moonsighting Committee',
  NorthAmerica: 'ISNA (North America)',
  Singapore: 'Singapore',
  Turkey: 'Diyanet (Turkey)',
  Tehran: 'Tehran',
} as const

export type MethodKey = keyof typeof METHODS

export interface PrayerTimeSettings {
  lat: number
  lng: number
  method: MethodKey
  madhab: 'hanafi' | 'shafi'
}

/** Fajr, Dhuhr, Asr, Maghrib, Isha. */
export type DayTimes = [Date, Date, Date, Date, Date]

const KEY = 'salah:v1:prayer-times'

export function loadSettings(): PrayerTimeSettings | null {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? 'null')
    if (raw && typeof raw.lat === 'number' && typeof raw.lng === 'number' && raw.method in METHODS) {
      return { lat: raw.lat, lng: raw.lng, method: raw.method, madhab: raw.madhab === 'shafi' ? 'shafi' : 'hanafi' }
    }
  } catch {
    /* ignore */
  }
  return null
}

export function saveSettings(s: PrayerTimeSettings | null) {
  try {
    if (s) localStorage.setItem(KEY, JSON.stringify(s))
    else localStorage.removeItem(KEY)
  } catch {
    /* ignore */
  }
}

export function computeTimes(day: Ymd, s: PrayerTimeSettings): DayTimes | null {
  try {
    const params = CalculationMethod[s.method]()
    params.madhab = s.madhab === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi
    const t = new PrayerTimes(new Coordinates(s.lat, s.lng), new Date(day.y, day.m, day.d), params)
    return [t.fajr, t.dhuhr, t.asr, t.maghrib, t.isha]
  } catch {
    return null
  }
}

/** Index of the next prayer after `now`, or 5 if all of today's times have passed. */
export function nextPrayerIndex(times: DayTimes, now: Date): number {
  const i = times.findIndex((t) => t.getTime() > now.getTime())
  return i === -1 ? 5 : i
}

const timeFmt = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' })
export const formatTime = (d: Date): string => timeFmt.format(d)

export function formatCountdown(ms: number): string {
  const mins = Math.max(0, Math.round(ms / 60000))
  const h = Math.floor(mins / 60)
  const m = mins % 60
  if (h === 0) return `${m} min`
  return m === 0 ? `${h} h` : `${h} h ${m} min`
}

/** Default method by rough region, so most people never need to open settings. */
export function guessMethod(lat: number, lng: number): MethodKey {
  if (lat > 5 && lat < 38 && lng > 60 && lng < 98) return 'Karachi' // South Asia
  if (lat > 12 && lat < 33 && lng > 34 && lng < 60) return 'UmmAlQura' // Arabian Peninsula
  if (lat > 20 && lat < 32 && lng > 24 && lng < 37) return 'Egyptian'
  if (lat > 36 && lat < 42 && lng > 26 && lng < 45) return 'Turkey'
  if (lat > 15 && lng < -50) return 'NorthAmerica'
  if (lat > -11 && lat < 8 && lng > 95 && lng < 142) return 'Singapore'
  return 'MuslimWorldLeague'
}

export const guessMadhab = (method: MethodKey): 'hanafi' | 'shafi' =>
  method === 'Karachi' || method === 'Turkey' ? 'hanafi' : 'shafi'
