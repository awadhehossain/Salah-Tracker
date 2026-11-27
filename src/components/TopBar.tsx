import { useEffect, useRef, useState } from 'react'
import type { User } from 'firebase/auth'
import { Cloud, CloudOff, HardDrive, LogOut, Moon, RefreshCw, Sun } from 'lucide-react'
import { GoogleIcon, Logo } from './icons'
import type { Theme } from '../hooks/useTheme'

function useOnline() {
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true)
    const off = () => setOnline(false)
    window.addEventListener('online', on)
    window.addEventListener('offline', off)
    return () => {
      window.removeEventListener('online', on)
      window.removeEventListener('offline', off)
    }
  }, [])
  return online
}

interface Props {
  theme: Theme
  onToggleTheme: () => void
  user?: User | null
  mode?: 'cloud' | 'local' | null
  pending?: boolean
  onSignIn?: () => void
  onSignOut?: () => void
  signInBusy?: boolean
}

export function TopBar({ theme, onToggleTheme, user, mode, pending, onSignIn, onSignOut, signInBusy }: Props) {
  const online = useOnline()
  return (
    <header className="topbar">
      <a className="brand" href="/" aria-label="Salah Tracker home">
        <Logo />
        <span>
          Salah<b>Tracker</b>
        </span>
      </a>
      <div className="topbar-right">
        {mode && <SyncPill mode={mode} pending={!!pending} online={online} />}
        <button
          className="icon-btn"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          title={theme === 'dark' ? 'Light mode' : 'Dark mode'}
        >
          {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        {user && onSignOut ? (
          <AccountMenu user={user} onSignOut={onSignOut} />
        ) : onSignIn ? (
          <button className="btn primary sm" onClick={onSignIn} disabled={signInBusy}>
            <GoogleIcon size={16} />
            <span className="hide-xs">Sign in</span>
          </button>
        ) : null}
      </div>
    </header>
  )
}

function SyncPill({ mode, pending, online }: { mode: 'cloud' | 'local'; pending: boolean; online: boolean }) {
  if (mode === 'local')
    return (
      <span className="pill" title="Progress is saved in this browser only">
        <HardDrive size={14} /> <span className="hide-xs">This device</span>
      </span>
    )
  if (!online)
    return (
      <span className="pill warn" title="Changes are saved on this device and will sync when you're back online">
        <CloudOff size={14} /> <span className="hide-xs">Offline</span>
      </span>
    )
  if (pending)
    return (
      <span className="pill" aria-live="polite">
        <RefreshCw size={14} className="spin" /> <span className="hide-xs">Saving…</span>
      </span>
    )
  return (
    <span className="pill ok" title="Saved to your Google account">
      <Cloud size={14} /> <span className="hide-xs">Synced</span>
    </span>
  )
}

function AccountMenu({ user, onSignOut }: { user: User; onSignOut: () => void }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!open) return
    const onDoc = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDoc)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDoc)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const initial = (user.displayName ?? user.email ?? '?').trim().charAt(0).toUpperCase()
  return (
    <div className="account" ref={ref}>
      <button className="avatar-btn" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-label="Account">
        {user.photoURL ? <img src={user.photoURL} alt="" referrerPolicy="no-referrer" /> : <span>{initial}</span>}
      </button>
      {open && (
        <div className="menu" role="menu">
          <div className="menu-who">
            <b>{user.displayName ?? 'Signed in'}</b>
            <span>{user.email}</span>
          </div>
          <button className="menu-item" role="menuitem" onClick={onSignOut}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  )
}
