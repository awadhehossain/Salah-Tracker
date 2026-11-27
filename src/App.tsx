import { Suspense, lazy, useCallback, useMemo, useState } from 'react'
import { useAuth } from './hooks/useAuth'
import { useTheme } from './hooks/useTheme'
import { ALL_DONE, maskToFlags } from './lib/prayers'
import { Landing } from './components/Landing'
import { Dashboard } from './components/Dashboard'
import { Logo } from './components/icons'

// Three.js is loaded in its own chunk so the tracker itself appears instantly.
const SkyScene = lazy(() => import('./components/SkyScene'))

export default function App() {
  const auth = useAuth()
  const { theme, toggle } = useTheme()
  const [todayMask, setTodayMask] = useState(0)
  const [celebrate, setCelebrate] = useState(0)

  const inApp = auth.status === 'signedIn' || auth.status === 'guest'
  // On the landing page every orb glows, as a preview of a complete day.
  const done = useMemo(() => maskToFlags(inApp ? todayMask : ALL_DONE), [inApp, todayMask])
  const onCelebrate = useCallback(() => setCelebrate((c) => c + 1), [])

  return (
    <>
      <div className="sky-bg" aria-hidden="true" />
      <Suspense fallback={null}>
        <SkyScene theme={theme} done={done} celebrate={celebrate} />
      </Suspense>
      {auth.status === 'loading' ? (
        <div className="splash" role="status" aria-label="Loading">
          <Logo size={56} />
        </div>
      ) : auth.status === 'signedOut' ? (
        <Landing auth={auth} theme={theme} onToggleTheme={toggle} />
      ) : (
        <Dashboard
          key={auth.user?.uid ?? 'guest'}
          auth={auth}
          theme={theme}
          onToggleTheme={toggle}
          onTodayMask={setTodayMask}
          onCelebrate={onCelebrate}
        />
      )}
    </>
  )
}
