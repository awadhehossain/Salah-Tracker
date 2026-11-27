import { useEffect, useRef } from 'react'
import { MapPin, X } from 'lucide-react'
import { METHODS, type MethodKey, type PrayerTimeSettings } from '../lib/prayerTimes'

interface Props {
  open: boolean
  settings: PrayerTimeSettings | null
  locating: boolean
  onClose: () => void
  onChange: (s: PrayerTimeSettings | null) => void
  onRelocate: () => void
}

export function PrayerTimesDialog({ open, settings, locating, onClose, onChange, onRelocate }: Props) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (open && !d.open) d.showModal()
    if (!open && d.open) d.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      className="dialog"
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      aria-labelledby="pt-title"
    >
      <div className="dialog-body">
        <header className="dialog-head">
          <h2 id="pt-title">Prayer times</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </header>
        {settings ? (
          <>
            <p className="muted">
              Calculated on your device for {settings.lat.toFixed(2)}°, {settings.lng.toFixed(2)}°. Your location is never
              uploaded.
            </p>
            <label className="field">
              <span>Calculation method</span>
              <select
                value={settings.method}
                onChange={(e) => onChange({ ...settings, method: e.target.value as MethodKey })}
              >
                {(Object.keys(METHODS) as MethodKey[]).map((k) => (
                  <option key={k} value={k}>
                    {METHODS[k]}
                  </option>
                ))}
              </select>
            </label>
            <fieldset className="field">
              <legend>Asr time</legend>
              <div className="segmented">
                <button
                  type="button"
                  aria-pressed={settings.madhab === 'hanafi'}
                  onClick={() => onChange({ ...settings, madhab: 'hanafi' })}
                >
                  Hanafi (later)
                </button>
                <button
                  type="button"
                  aria-pressed={settings.madhab === 'shafi'}
                  onClick={() => onChange({ ...settings, madhab: 'shafi' })}
                >
                  Shafi'i, Maliki, Hanbali
                </button>
              </div>
            </fieldset>
            <div className="dialog-actions">
              <button className="btn ghost" onClick={onRelocate} disabled={locating}>
                <MapPin size={16} /> {locating ? 'Locating…' : 'Update my location'}
              </button>
              <button
                className="btn ghost danger"
                onClick={() => {
                  onChange(null)
                  onClose()
                }}
              >
                Hide prayer times
              </button>
            </div>
          </>
        ) : (
          <p className="muted">Prayer times are turned off.</p>
        )}
      </div>
    </dialog>
  )
}
