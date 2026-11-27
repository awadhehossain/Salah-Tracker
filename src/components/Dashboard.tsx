import { useCallback, useEffect, useMemo, useState } from 'react'
import { isFirebaseConfigured } from '../lib/firebase'
import { LocalStore, type YearStore } from '../lib/store'
import type { CloudStore } from '../lib/cloudStore'
import { ALL_DONE, PRAYERS, toggleBit } from '../lib/prayers'
import { MONTHS, addDays, clampYear, localeFirstDay, sameDay, ymdNum, type Ymd } from '../lib/dates'
import { bestStreakInYear, currentStreak, maskOf, monthStats, pct, yearStats } from '../lib/stats'
import { prefersReducedMotion, vibrate } from '../lib/env'
import { useTrackerData } from '../hooks/useTrackerData'
import { useClock, useToday } from '../hooks/useClock'
import { usePrayerTimes } from '../hooks/usePrayerTimes'
import { computeTimes } from '../lib/prayerTimes'
import type { AuthApi } from '../hooks/useAuth'
import type { Theme } from '../hooks/useTheme'
import { TopBar } from './TopBar'
import { DayCard } from './DayCard'
import { Picker } from './Picker'
import { MonthView, type MonthViewMode } from './MonthView'
import { StatsPanel } from './StatsPanel'
import { YearHeatmap } from './YearHeatmap'
import { PrayerTimesDialog } from './PrayerTimesDialog'
import { ImportBanner } from './ImportBanner'
import { Toast, type ToastMsg } from './Toast'
import { Logo } from './icons'

interface Props {
  auth: AuthApi
  theme: Theme
  onToggleTheme: () => void
  onTodayMask: (mask: number) => void
  onCelebrate: () => void
}

const VIEW_KEY = 'salah:v1:view'

function readUrl(): { y?: number; m?: number } {
  const p = new URLSearchParams(location.search)
  const y = Number(p.get('y'))
  const m = Number(p.get('m'))
  return {
    y: Number.isInteger(y) && y > 0 ? clampYear(y) : undefined,
    m: Number.isInteger(m) && m >= 1 && m <= 12 ? m - 1 : undefined,
  }
}

function greeting(now: Date): string {
  const h = now.getHours()
  if (h < 5) return 'Peaceful night'
  if (h < 12) return 'Good morning'
  if (h < 17) return 'Good afternoon'
  return 'Good evening'
}

export function Dashboard({ auth, theme, onToggleTheme, onTodayMask, onCelebrate }: Props) {
  const uid = auth.user?.uid
  // Signed in: Firestore-backed store, loaded on demand. Guest: this browser's localStorage.
  const [store, setStore] = useState<YearStore | null>(() => (uid ? null : new LocalStore()))
  const [loadError, setLoadError] = useState(false)
  useEffect(() => {
    if (!uid) return
    let alive = true
    import('../lib/cloudStore')
      .then(({ CloudStore }) => alive && setStore(new CloudStore(uid)))
      .catch((err) => {
        console.error(err)
        if (alive) setLoadError(true)
      })
    return () => {
      alive = false
    }
  }, [uid])

  const now = useClock()
  const today = useToday(now)
  const [init] = useState(readUrl)
  const [year, setYear] = useState(init.y ?? today.y)
  const [month, setMonth] = useState(init.m ?? today.m)
  const [selected, setSelected] = useState<Ymd>(today)
  const [view, setViewState] = useState<MonthViewMode>(() => {
    const v = localStorage.getItem(VIEW_KEY)
    return v === 'list' || v === 'calendar' ? v : window.innerWidth < 640 ? 'list' : 'calendar'
  })
  const firstDay = useMemo(() => localeFirstDay(), [])
  const [toast, setToast] = useState<ToastMsg | null>(null)
  const [ptOpen, setPtOpen] = useState(false)

  const notify = useCallback((text: string, tone: ToastMsg['tone'] = 'info') => setToast({ id: Date.now(), text, tone }), [])
  const { clearError } = auth
  const clearToast = useCallback(() => {
    setToast(null)
    clearError()
  }, [clearError])
  // Sign-in errors (e.g. from the "Sign in" button in guest mode) show as a toast too.
  const shownToast: ToastMsg | null = toast ?? (auth.error ? { id: 0, text: auth.error, tone: 'error' } : null)

  const { data, getMask, setMask, pending } = useTrackerData(
    store,
    [year, today.y, today.y - 1, selected.y],
    (msg) => notify(msg, 'error'),
  )
  const pt = usePrayerTimes(selected)
  const nextFajr = useMemo(() => {
    if (!pt.settings) return null
    return computeTimes(addDays(today, 1), pt.settings)?.[0] ?? null
  }, [pt.settings, today])

  // Keep ?y=&m= in the address bar so a bookmark reopens the same month.
  useEffect(() => {
    const u = new URL(location.href)
    u.searchParams.set('y', String(year))
    u.searchParams.set('m', String(month + 1))
    history.replaceState(null, '', u)
  }, [year, month])

  // Midnight rollover: if the person was looking at "today", follow it to the new day.
  const [prevToday, setPrevToday] = useState(today)
  if (prevToday !== today) {
    setPrevToday(today)
    if (sameDay(selected, prevToday)) setSelected(today)
  }

  const todayMask = maskOf(data, today)
  useEffect(() => onTodayMask(todayMask), [todayMask, onTodayMask])

  const celebrate = useCallback(() => {
    onCelebrate()
    if (prefersReducedMotion()) return
    import('canvas-confetti').then(({ default: confetti }) =>
      confetti({
        particleCount: 120,
        spread: 80,
        startVelocity: 38,
        origin: { y: 0.35 },
        colors: PRAYERS.map((p) => p.hex),
        disableForReducedMotion: true,
      }),
    )
  }, [onCelebrate])

  const toggle = useCallback(
    (day: Ymd, index: number) => {
      if (ymdNum(day) > ymdNum(today)) return
      const prev = getMask(day)
      const next = toggleBit(prev, index)
      setMask(day, next)
      vibrate()
      if (next === ALL_DONE && prev !== ALL_DONE) celebrate()
    },
    [getMask, setMask, today, celebrate],
  )

  const goTo = useCallback((day: Ymd) => {
    setSelected(day)
    setYear(day.y)
    setMonth(day.m)
  }, [])

  const selectFromMonth = useCallback(
    (day: Ymd) => {
      goTo(day)
      if (window.innerWidth < 960) {
        document.getElementById('day-card')?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
      }
    },
    [goTo],
  )

  const shiftDay = (delta: number) => {
    const nd = addDays(selected, delta)
    if (ymdNum(nd) <= ymdNum(today)) goTo(nd)
  }

  const setView = (v: MonthViewMode) => {
    setViewState(v)
    try {
      localStorage.setItem(VIEW_KEY, v)
    } catch {
      /* ignore */
    }
  }

  const yearDays = data[year]
  const mStats = useMemo(() => monthStats(yearDays, year, month, today), [yearDays, year, month, today])
  const monthPcts = useMemo(
    () => MONTHS.map((_, m) => {
      const s = monthStats(yearDays, year, m, today)
      return pct(s.done, s.possible)
    }),
    [yearDays, year, today],
  )
  const yStats = useMemo(() => yearStats(yearDays, year, today), [yearDays, year, today])
  const streak = useMemo(() => currentStreak(data, today), [data, today])
  const best = useMemo(() => bestStreakInYear(yearDays, year), [yearDays, year])

  const firstName = auth.user?.displayName?.split(' ')[0]
  const cloud = store?.kind === 'cloud' ? (store as CloudStore) : null

  if (!store) {
    return (
      <div className="splash" role="status" aria-label="Loading your tracker">
        {loadError ? (
          <p className="notice error">Could not load your tracker. Check your connection and reload the page.</p>
        ) : (
          <Logo size={56} />
        )}
      </div>
    )
  }

  return (
    <div className="shell">
      <TopBar
        theme={theme}
        onToggleTheme={onToggleTheme}
        user={auth.user}
        mode={store.kind}
        pending={pending}
        onSignIn={isFirebaseConfigured && !auth.user ? auth.signInWithGoogle : undefined}
        onSignOut={auth.signOutUser}
        signInBusy={auth.busy}
      />
      <main className="dash">
        {cloud && <ImportBanner store={cloud} onDone={(msg, ok) => notify(msg, ok ? 'success' : 'error')} />}

        <div className="dash-hero">
          <div className="greeting">
            <p className="eyebrow">{greeting(now)}</p>
            <h1>
              Assalamu alaikum{firstName ? <>, <span className="grad-text">{firstName}</span></> : ''}
            </h1>
          </div>
          <DayCard
            day={selected}
            today={today}
            now={now}
            mask={maskOf(data, selected)}
            onToggle={(i) => toggle(selected, i)}
            onShift={shiftDay}
            onToday={() => goTo(today)}
            times={pt.times}
            nextFajr={nextFajr}
            hasTimeSettings={!!pt.settings}
            onRequestLocation={pt.requestLocation}
            onOpenTimeSettings={() => setPtOpen(true)}
            locating={pt.locating}
            timeError={pt.error}
          />
        </div>

        <Picker
          year={year}
          month={month}
          todayYear={today.y}
          monthPct={monthPcts}
          onYear={(y) => setYear(clampYear(y))}
          onMonth={setMonth}
          onToday={() => goTo(today)}
        />

        <div className="dash-grid">
          <MonthView
            year={year}
            month={month}
            days={yearDays}
            today={today}
            selected={selected}
            stats={mStats}
            view={view}
            firstDay={firstDay}
            onView={setView}
            onSelect={selectFromMonth}
            onToggle={toggle}
          />
          <aside className="dash-side">
            <StatsPanel
              year={year}
              month={month}
              stats={mStats}
              streak={streak}
              best={best}
              yearDone={yStats.done}
              yearPossible={yStats.possible}
            />
            <YearHeatmap year={year} month={month} days={yearDays} today={today} firstDay={firstDay} onMonth={setMonth} />
          </aside>
        </div>

        <footer className="foot">
          {store.kind === 'local' ? (
            <p>
              Saved in this browser only.
              {isFirebaseConfigured && (
                <>
                  {' '}
                  <button className="link-btn" onClick={auth.signInWithGoogle}>
                    Sign in with Google
                  </button>{' '}
                  to keep it safe and use it on every device.
                </>
              )}
            </p>
          ) : (
            <p>Saved to your Google account · works offline and syncs when you're back online.</p>
          )}
        </footer>
      </main>

      <PrayerTimesDialog
        open={ptOpen}
        settings={pt.settings}
        locating={pt.locating}
        onClose={() => setPtOpen(false)}
        onChange={pt.setSettings}
        onRelocate={pt.requestLocation}
      />
      <Toast toast={shownToast} onDone={clearToast} />
    </div>
  )
}
