import { useCallback, useEffect, useRef, useState } from 'react'
import { dayKey, type Ymd } from '../lib/dates'
import type { DaysMap, YearStore } from '../lib/store'
import type { YearData } from '../lib/stats'

/**
 * Subscribes to the given years in the store and exposes optimistic setters.
 * The latest values are mirrored in a ref so rapid taps never compute from stale state.
 */
export function useTrackerData(store: YearStore | null, years: number[], onError: (msg: string) => void) {
  const [data, setData] = useState<YearData>({})
  const [pendingYears, setPendingYears] = useState<Record<number, boolean>>({})
  const latest = useRef<YearData>({})
  const onErrorRef = useRef(onError)
  useEffect(() => {
    onErrorRef.current = onError
  })

  const yearsKey = [...new Set(years)].sort().join(',')

  useEffect(() => {
    if (!store) return
    const list = yearsKey.split(',').map(Number)
    const unsubs = list.map((year) =>
      store.subscribe(
        year,
        (days: DaysMap, meta) => {
          latest.current = { ...latest.current, [year]: days }
          setData(latest.current)
          setPendingYears((p) => (p[year] === meta.pending ? p : { ...p, [year]: meta.pending }))
        },
        (err) => {
          console.error(err)
          onErrorRef.current('Could not load your data. Check your connection.')
        },
      ),
    )
    return () => {
      unsubs.forEach((u) => u())
      // A year we stop listening to can't report "saved" any more; don't leave it stuck on "Saving…".
      setPendingYears((p) => {
        const next = { ...p }
        list.forEach((y) => delete next[y])
        return next
      })
    }
  }, [store, yearsKey])

  const getMask = useCallback((day: Ymd) => latest.current[day.y]?.[dayKey(day.m, day.d)] ?? 0, [])

  const setMask = useCallback(
    (day: Ymd, mask: number) => {
      if (!store) return
      const key = dayKey(day.m, day.d)
      const prevYear = latest.current[day.y] ?? {}
      const prev = prevYear[key] ?? 0
      if (prev === mask) return
      const nextYear = { ...prevYear }
      if (mask > 0) nextYear[key] = mask
      else delete nextYear[key]
      latest.current = { ...latest.current, [day.y]: nextYear }
      setData(latest.current)
      store.setDay(day.y, key, mask).catch((err) => {
        console.error(err)
        // Roll back only if nothing newer has been written for that day since.
        const cur = latest.current[day.y] ?? {}
        if ((cur[key] ?? 0) === mask) {
          const rolled = { ...cur }
          if (prev > 0) rolled[key] = prev
          else delete rolled[key]
          latest.current = { ...latest.current, [day.y]: rolled }
          setData(latest.current)
        }
        onErrorRef.current('Could not save that change. Please try again.')
      })
    },
    [store],
  )

  const pending = Object.values(pendingYears).some(Boolean)
  return { data, getMask, setMask, pending }
}
