import { CalendarDays, Cloud, Flame, Info, ShieldCheck, Sparkles } from 'lucide-react'
import { PRAYERS } from '../lib/prayers'
import { isFirebaseConfigured } from '../lib/firebase'
import { isInAppBrowser } from '../lib/env'
import { cssVars } from '../lib/css'
import { GoogleIcon } from './icons'
import { PRAYER_ICONS } from '../lib/prayerIcons'
import { TopBar } from './TopBar'
import type { AuthApi } from '../hooks/useAuth'
import type { Theme } from '../hooks/useTheme'

interface Props {
  auth: AuthApi
  theme: Theme
  onToggleTheme: () => void
}

export function Landing({ auth, theme, onToggleTheme }: Props) {
  const inApp = isInAppBrowser()
  return (
    <div className="shell">
      <TopBar theme={theme} onToggleTheme={onToggleTheme} />
      <main className="landing">
        <section className="hero">
          <p className="eyebrow">
            <Sparkles size={15} /> Your five daily prayers, beautifully tracked
          </p>
          <h1>
            Never lose track of a <span className="grad-text">single salah.</span>
          </h1>
          <p className="lead">
            Tick off Fajr to Isha in one tap, see any month or year at a glance, and build streaks that keep you going.
            {isFirebaseConfigured && ' Sign in with Google and your tracker follows you to every device.'}
          </p>

          <div className="cta-row">
            {isFirebaseConfigured && (
              <button className="btn primary lg" onClick={auth.signInWithGoogle} disabled={auth.busy}>
                <GoogleIcon /> {auth.busy ? 'Opening Google…' : 'Continue with Google'}
              </button>
            )}
            <button className={`btn lg ${isFirebaseConfigured ? 'ghost' : 'primary'}`} onClick={auth.continueAsGuest}>
              {isFirebaseConfigured ? 'Try without an account' : 'Start tracking'}
            </button>
          </div>

          {inApp && isFirebaseConfigured && (
            <p className="notice warn" role="note">
              <Info size={16} />
              <span>
                You opened this link inside an app. Google sign-in only works in a real browser: tap the <b>⋮</b> or{' '}
                <b>…</b> menu and choose <b>Open in Chrome</b> or <b>Open in Safari</b>.
              </span>
            </p>
          )}
          {auth.error && (
            <p className="notice error" role="alert">
              <Info size={16} />
              <span>{auth.error}</span>
            </p>
          )}
          {!isFirebaseConfigured && (
            <p className="notice" role="note">
              <Info size={16} />
              <span>
                Google sign-in isn't set up on this copy yet, so progress is saved in this browser only. Developers: add
                the Firebase keys described in the README.
              </span>
            </p>
          )}

          <ul className="prayer-strip" aria-label="The five daily prayers">
            {PRAYERS.map((p) => {
              const Icon = PRAYER_ICONS[p.id]
              return (
                <li key={p.id} style={cssVars({ '--c': p.hex })}>
                  <Icon size={18} />
                  <span>{p.name}</span>
                  <span className="ar" lang="ar">
                    {p.arabic}
                  </span>
                </li>
              )
            })}
          </ul>
        </section>

        <section className="features" aria-label="Features">
          <article className="card feature">
            <Cloud size={22} />
            <h2>Synced with Google</h2>
            <p>Sign in once. Your ticks are saved to your account and appear on your phone, laptop and tablet.</p>
          </article>
          <article className="card feature">
            <CalendarDays size={22} />
            <h2>Any year, any month</h2>
            <p>Jump to any month, catch up on missed days in the list view, and see a whole year in one heatmap.</p>
          </article>
          <article className="card feature">
            <Flame size={22} />
            <h2>Streaks and insights</h2>
            <p>Count perfect days, keep your streak alive, and find the prayer that needs a little more care.</p>
          </article>
        </section>

        <p className="privacy">
          <ShieldCheck size={15} /> Only you can see your tracker. It works offline too.
        </p>
      </main>
    </div>
  )
}
