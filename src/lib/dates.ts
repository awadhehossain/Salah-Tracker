export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
] as const

export const MONTHS_SHORT = MONTHS.map((m) => m.slice(0, 3))

export const WEEKDAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const

/** A calendar day with a 0-based month, like JavaScript's Date. */
export interface Ymd {
  y: number
  m: number
  d: number
}

export const MIN_YEAR = 1950
export const MAX_YEAR = 2150

export function todayYmd(now = new Date()): Ymd {
  return { y: now.getFullYear(), m: now.getMonth(), d: now.getDate() }
}

export const toDate = ({ y, m, d }: Ymd): Date => new Date(y, m, d)

export const daysInMonth = (y: number, m: number): number => new Date(y, m + 1, 0).getDate()

export const isLeapYear = (y: number): boolean => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0

export const daysInYear = (y: number): number => (isLeapYear(y) ? 366 : 365)

/** Sortable number, e.g. 2027-03-05 -> 20270305. */
export const ymdNum = ({ y, m, d }: Ymd): number => y * 10000 + (m + 1) * 100 + d

export const sameDay = (a: Ymd, b: Ymd): boolean => a.y === b.y && a.m === b.m && a.d === b.d

/** Storage key for a day inside its year document: "MMDD", e.g. "0305". */
export const dayKey = (m: number, d: number): string =>
  `${String(m + 1).padStart(2, '0')}${String(d).padStart(2, '0')}`

export function addDays(day: Ymd, delta: number): Ymd {
  const dt = new Date(day.y, day.m, day.d + delta)
  return todayYmd(dt)
}

export const weekday = (day: Ymd): number => toDate(day).getDay()

export const isFriday = (day: Ymd): boolean => weekday(day) === 5

const longFmt = new Intl.DateTimeFormat(undefined, {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export const formatLong = (day: Ymd): string => longFmt.format(toDate(day))

let hijriFmt: Intl.DateTimeFormat | null = null
try {
  hijriFmt = new Intl.DateTimeFormat('en-u-ca-islamic-umalqura', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
} catch {
  hijriFmt = null
}

/** Hijri date (Umm al-Qura), e.g. "17 Jumada II 1448 AH". Local moon sighting may differ by a day. */
export function formatHijri(day: Ymd): string {
  if (!hijriFmt) return ''
  try {
    const parts = hijriFmt.formatToParts(toDate(day))
    const get = (t: string) => parts.find((p) => p.type === t)?.value ?? ''
    return `${get('day')} ${get('month')} ${get('year')} AH`.trim()
  } catch {
    return ''
  }
}

/** First day of the week for the user's locale (0 = Sunday … 6 = Saturday). */
export function localeFirstDay(): number {
  try {
    const loc = new Intl.Locale(navigator.language) as Intl.Locale & {
      getWeekInfo?: () => { firstDay: number }
      weekInfo?: { firstDay: number }
    }
    const info = loc.getWeekInfo?.() ?? loc.weekInfo
    if (info?.firstDay) return info.firstDay % 7
  } catch {
    /* fall through */
  }
  return 0
}

export const clampYear = (y: number): number => Math.min(MAX_YEAR, Math.max(MIN_YEAR, y))
