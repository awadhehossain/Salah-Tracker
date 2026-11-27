import { ALL_DONE } from './prayers'

/** One year of progress: "MMDD" -> 5-bit prayer mask. Days with nothing logged are absent. */
export type DaysMap = Record<string, number>

export interface SnapshotMeta {
  /** Local changes not yet confirmed by the server. */
  pending: boolean
}

export interface YearStore {
  readonly kind: 'cloud' | 'local'
  subscribe(
    year: number,
    onData: (days: DaysMap, meta: SnapshotMeta) => void,
    onError: (err: unknown) => void,
  ): () => void
  setDay(year: number, key: string, mask: number): Promise<void>
}

export function sanitize(raw: unknown): DaysMap {
  const out: DaysMap = {}
  if (!raw || typeof raw !== 'object') return out
  for (const [k, v] of Object.entries(raw as Record<string, unknown>)) {
    if (/^\d{4}$/.test(k) && typeof v === 'number' && v > 0) out[k] = v & ALL_DONE
  }
  return out
}

/* ------------------------------------------------------------------ */
/* Local store: localStorage, for guest / device-only mode             */
/* ------------------------------------------------------------------ */

const LOCAL_PREFIX = 'salah:v1:local:'
const localKey = (year: number) => `${LOCAL_PREFIX}${year}`

function readLocal(year: number): DaysMap {
  try {
    return sanitize(JSON.parse(localStorage.getItem(localKey(year)) ?? '{}'))
  } catch {
    return {}
  }
}

type Listener = (days: DaysMap, meta: SnapshotMeta) => void

export class LocalStore implements YearStore {
  readonly kind = 'local' as const
  private listeners = new Map<number, Set<Listener>>()

  subscribe(year: number, onData: Listener, onError: (err: unknown) => void) {
    const set = this.listeners.get(year) ?? new Set<Listener>()
    set.add(onData)
    this.listeners.set(year, set)
    try {
      onData(readLocal(year), { pending: false })
    } catch (err) {
      onError(err)
    }
    // Keep several open tabs in step.
    const onStorage = (e: StorageEvent) => {
      if (e.key === localKey(year)) onData(readLocal(year), { pending: false })
    }
    window.addEventListener('storage', onStorage)
    return () => {
      set.delete(onData)
      window.removeEventListener('storage', onStorage)
    }
  }

  async setDay(year: number, key: string, mask: number) {
    const days = readLocal(year)
    if (mask > 0) days[key] = mask
    else delete days[key]
    localStorage.setItem(localKey(year), JSON.stringify(days))
    this.listeners.get(year)?.forEach((cb) => cb({ ...days }, { pending: false }))
  }
}

/** Years that have device-only data, with the number of prayers logged in each. */
export function localYearsWithData(): { year: number; days: DaysMap }[] {
  const out: { year: number; days: DaysMap }[] = []
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (!k?.startsWith(LOCAL_PREFIX)) continue
      const year = Number(k.slice(LOCAL_PREFIX.length))
      const days = readLocal(year)
      if (Number.isInteger(year) && Object.keys(days).length) out.push({ year, days })
    }
  } catch {
    /* storage unavailable */
  }
  return out.sort((a, b) => a.year - b.year)
}

export function clearLocalData() {
  try {
    const keys: string[] = []
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k?.startsWith(LOCAL_PREFIX)) keys.push(k)
    }
    keys.forEach((k) => localStorage.removeItem(k))
  } catch {
    /* ignore */
  }
}
