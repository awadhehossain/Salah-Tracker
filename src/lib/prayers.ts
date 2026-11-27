/**
 * The five daily prayers. A day's progress is stored as a 5-bit mask:
 * bit 0 = Fajr, bit 1 = Dhuhr, bit 2 = Asr, bit 3 = Maghrib, bit 4 = Isha.
 * 0 means nothing logged, 31 (0b11111) means all five prayed.
 */
export type PrayerId = 'fajr' | 'dhuhr' | 'asr' | 'maghrib' | 'isha'

export interface PrayerMeta {
  id: PrayerId
  index: number
  name: string
  arabic: string
  short: string
  /** Raw colour, used by the 3D scene and SVG. Matches --p-<id> in CSS. */
  hex: string
}

export const PRAYERS: readonly PrayerMeta[] = [
  { id: 'fajr', index: 0, name: 'Fajr', arabic: 'الفجر', short: 'F', hex: '#17A2B2' },
  { id: 'dhuhr', index: 1, name: 'Dhuhr', arabic: 'الظهر', short: 'D', hex: '#E0A21B' },
  { id: 'asr', index: 2, name: 'Asr', arabic: 'العصر', short: 'A', hex: '#EE6A2C' },
  { id: 'maghrib', index: 3, name: 'Maghrib', arabic: 'المغرب', short: 'M', hex: '#D93C74' },
  { id: 'isha', index: 4, name: 'Isha', arabic: 'العشاء', short: 'I', hex: '#6A63E8' },
]

export const ALL_DONE = 0b11111
export const PRAYER_COUNT = PRAYERS.length

export const isDone = (mask: number, index: number): boolean => ((mask >> index) & 1) === 1

export const toggleBit = (mask: number, index: number): number => (mask ^ (1 << index)) & ALL_DONE

export function countDone(mask: number): number {
  let m = mask & ALL_DONE
  let n = 0
  while (m) {
    n += m & 1
    m >>= 1
  }
  return n
}

export const maskToFlags = (mask: number): boolean[] => PRAYERS.map((p) => isDone(mask, p.index))
