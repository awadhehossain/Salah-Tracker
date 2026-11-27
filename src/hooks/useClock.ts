import { useEffect, useMemo, useState } from 'react'
import { todayYmd, ymdNum, type Ymd } from '../lib/dates'

/** Current time, refreshed every 30 s, so "today" rolls over at midnight and countdowns tick. */
export function useClock() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30_000)
    const onVisible = () => document.visibilityState === 'visible' && setNow(new Date())
    document.addEventListener('visibilitychange', onVisible)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', onVisible)
    }
  }, [])
  return now
}

/** Stable Ymd object for today that only changes identity when the date changes. */
export function useToday(now: Date): Ymd {
  const key = ymdNum(todayYmd(now))
  // eslint-disable-next-line react-hooks/exhaustive-deps
  return useMemo(() => todayYmd(now), [key])
}
