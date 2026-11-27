import { addDays, dayKey, daysInMonth, ymdNum, type Ymd } from './dates'
import { ALL_DONE, PRAYER_COUNT, countDone, isDone } from './prayers'
import type { DaysMap } from './store'

export type YearData = Record<number, DaysMap | undefined>

export const maskOf = (data: YearData, day: Ymd): number => data[day.y]?.[dayKey(day.m, day.d)] ?? 0

/** How many days of this month have already started (future days can't be counted yet). */
export function elapsedDaysInMonth(y: number, m: number, today: Ymd): number {
  const total = daysInMonth(y, m)
  const first = ymdNum({ y, m, d: 1 })
  const last = ymdNum({ y, m, d: total })
  const t = ymdNum(today)
  if (t < first) return 0
  if (t > last) return total
  return today.d
}

export interface MonthStats {
  done: number
  possible: number
  perfectDays: number
  perPrayer: number[]
  elapsed: number
}

export function monthStats(days: DaysMap | undefined, y: number, m: number, today: Ymd): MonthStats {
  const elapsed = elapsedDaysInMonth(y, m, today)
  const perPrayer = new Array(PRAYER_COUNT).fill(0)
  let done = 0
  let perfectDays = 0
  for (let d = 1; d <= elapsed; d++) {
    const mask = days?.[dayKey(m, d)] ?? 0
    done += countDone(mask)
    if (mask === ALL_DONE) perfectDays++
    for (let i = 0; i < PRAYER_COUNT; i++) if (isDone(mask, i)) perPrayer[i]++
  }
  return { done, possible: elapsed * PRAYER_COUNT, perfectDays, perPrayer, elapsed }
}

export function yearStats(days: DaysMap | undefined, y: number, today: Ymd) {
  let done = 0
  let possible = 0
  let perfectDays = 0
  for (let m = 0; m < 12; m++) {
    const s = monthStats(days, y, m, today)
    done += s.done
    possible += s.possible
    perfectDays += s.perfectDays
  }
  return { done, possible, perfectDays }
}

/**
 * Consecutive days with all five prayers, ending today. Today still counts as "in progress":
 * if it isn't complete yet, the streak runs up to yesterday.
 */
export function currentStreak(data: YearData, today: Ymd): number {
  let day = maskOf(data, today) === ALL_DONE ? today : addDays(today, -1)
  let streak = 0
  for (let i = 0; i < 3700; i++) {
    if (data[day.y] === undefined) break // year not loaded
    if (maskOf(data, day) !== ALL_DONE) break
    streak++
    day = addDays(day, -1)
  }
  return streak
}

export function bestStreakInYear(days: DaysMap | undefined, y: number): number {
  if (!days) return 0
  let best = 0
  let run = 0
  for (let m = 0; m < 12; m++) {
    const n = daysInMonth(y, m)
    for (let d = 1; d <= n; d++) {
      if ((days[dayKey(m, d)] ?? 0) === ALL_DONE) {
        run++
        if (run > best) best = run
      } else run = 0
    }
  }
  return best
}

export const pct = (done: number, possible: number): number =>
  possible > 0 ? Math.round((done / possible) * 100) : 0
