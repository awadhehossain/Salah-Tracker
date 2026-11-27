import { useState } from 'react'
import { UploadCloud } from 'lucide-react'
import { clearLocalData, localYearsWithData } from '../lib/store'
import type { CloudStore } from '../lib/cloudStore'
import { countDone } from '../lib/prayers'

const DISMISS_KEY = 'salah:v1:import-dismissed'

/** After signing in, offer to move prayers logged in device-only mode into the Google account. */
export function ImportBanner({ store, onDone }: { store: CloudStore; onDone: (msg: string, ok: boolean) => void }) {
  const [local] = useState(localYearsWithData)
  const [hidden, setHidden] = useState(() => sessionStorage.getItem(DISMISS_KEY) === '1')
  const [busy, setBusy] = useState(false)

  const total = local.reduce((n, y) => n + Object.values(y.days).reduce((a, m) => a + countDone(m), 0), 0)
  if (hidden || total === 0) return null

  const doImport = async () => {
    setBusy(true)
    try {
      for (const { year, days } of local) await store.mergeYear(year, days)
      clearLocalData()
      setHidden(true)
      onDone(`Added ${total} prayers to your account.`, true)
    } catch (err) {
      console.error(err)
      onDone('Import failed. Please try again.', false)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="card banner" role="region" aria-label="Import device data">
      <UploadCloud size={20} />
      <p>
        You logged <b>{total} prayers</b> on this device before signing in. Add them to your Google account?
      </p>
      <div className="banner-actions">
        <button className="btn primary sm" onClick={doImport} disabled={busy}>
          {busy ? 'Adding…' : 'Add to my account'}
        </button>
        <button
          className="btn ghost sm"
          onClick={() => {
            sessionStorage.setItem(DISMISS_KEY, '1')
            setHidden(true)
          }}
        >
          Not now
        </button>
      </div>
    </div>
  )
}
