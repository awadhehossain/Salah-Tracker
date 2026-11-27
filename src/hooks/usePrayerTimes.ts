import { useCallback, useMemo, useState } from 'react'
import type { Ymd } from '../lib/dates'
import {
  computeTimes,
  guessMadhab,
  guessMethod,
  loadSettings,
  saveSettings,
  type PrayerTimeSettings,
} from '../lib/prayerTimes'

export function usePrayerTimes(day: Ymd) {
  const [settings, setSettingsState] = useState<PrayerTimeSettings | null>(loadSettings)
  const [locating, setLocating] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const setSettings = useCallback((s: PrayerTimeSettings | null) => {
    saveSettings(s)
    setSettingsState(s)
  }, [])

  const requestLocation = useCallback(() => {
    if (!('geolocation' in navigator)) {
      setError('Location is not available in this browser.')
      return
    }
    setLocating(true)
    setError(null)
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        // Round to ~1 km: plenty for prayer times, kinder to privacy.
        const lat = Math.round(pos.coords.latitude * 100) / 100
        const lng = Math.round(pos.coords.longitude * 100) / 100
        const prev = loadSettings()
        const method = prev?.method ?? guessMethod(lat, lng)
        setSettings({ lat, lng, method, madhab: prev?.madhab ?? guessMadhab(method) })
        setLocating(false)
      },
      (err) => {
        setLocating(false)
        setError(err.code === err.PERMISSION_DENIED ? 'Location permission was denied.' : 'Could not get your location.')
      },
      { enableHighAccuracy: false, timeout: 15000, maximumAge: 6 * 3600 * 1000 },
    )
  }, [setSettings])

  const times = useMemo(() => (settings ? computeTimes(day, settings) : null), [day, settings])

  return { settings, setSettings, times, requestLocation, locating, error }
}
